#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { diag, formatPretty, hasErrors, toJsonReport, type Diagnostic, type JsonReport } from '@marrow/diagnostics';
import { IconCatalog } from '@marrow/icons';
import type { Topology } from '@marrow/model';
import { topologyJsonSchema, validateSource } from '@marrow/schema';
import { createSiteBuilder, TopologyTooLargeError, type BuildOptions } from '@marrow/site';
import { loadConfig } from './config.js';
import { importV1 } from './import-v1.js';
import { loadIconCatalog } from './packs.js';

const USAGE = `marrow — agent-driven network topology studio (v2)

usage:
  marrow validate <file...> [--json] [--no-icons] [--no-geometry] [--packs <dir>] [--config <file.yaml>]
  marrow build <file> [-o <out.html>] [--single] [--redact] [--packs <dir>]
  marrow share <file> [--public] [--author <name>] [--server <url>] [--json] [--packs <dir>]
  marrow add <component...> [--out <dir>]
  marrow serve [file-or-dir] [--port <n>] [--packs <dir>]      (defaults to ./input)
  marrow import <v1-file> [-o <out.yaml>] [--packs <dir>]
  marrow snapshot <file> [-o <out.png>] [--focus <device-id>] [--theme <dark|light>] [--redact] [--json] [--packs <dir>]
  marrow icons search <query...> [--json] [--max <n>] [--packs <dir>]
  marrow icons packs [--packs <dir>]
  marrow icons fetch [pack...] [--yes] [--packs <dir>]
  marrow icons index [pack] [--packs <dir>]
  marrow schema

exit codes: 0 valid · 1 validation errors · 2 usage or I/O error`;

/** The slice of build options that marrow.config.yaml contributes to every build. */
type GlobalConfig = Pick<BuildOptions, 'brand' | 'themeConfig' | 'defaults' | 'watermark'>;

/** Global settings from marrow.config.yaml, as build options; --config points elsewhere. */
function globalConfig(explicit?: string): GlobalConfig {
  const { brand, theme, layout, watermark, problems } = loadConfig(explicit);
  for (const problem of problems) console.error(`warning: ${problem}`);
  return {
    ...(brand !== undefined ? { brand } : {}),
    ...(theme !== undefined ? { themeConfig: theme } : {}),
    ...(layout !== undefined ? { defaults: layout } : {}),
    ...(watermark !== undefined ? { watermark } : {}),
  };
}

function main(argv: string[]): number | Promise<number> {
  const [command, ...rest] = argv;
  switch (command) {
    case 'validate':
      return cmdValidate(rest);
    case 'build':
      return cmdBuild(rest);
    case 'share':
      return cmdShare(rest);
    case 'serve':
      return cmdServe(rest);
    case 'import':
      return cmdImport(rest);
    case 'snapshot':
      return cmdSnapshot(rest);
    case 'add':
      return cmdAdd(rest);
    case 'icons':
      return cmdIcons(rest);
    case 'schema':
      console.log(JSON.stringify(topologyJsonSchema(), null, 2));
      return 0;
    case undefined:
    case 'help':
    case '--help':
    case '-h':
      console.log(USAGE);
      return command === undefined ? 2 : 0;
    default:
      console.error(`unknown command "${command}"\n\n${USAGE}`);
      return 2;
  }
}

type ParsedArgs<T> = { ok: true; args: T } | { ok: false; message: string };

/** parseArgs throws on unknown flags — surface that as a usage error (exit 2), never a stack trace. */
function safeParseArgs<T>(fn: () => T): ParsedArgs<T> {
  try {
    return { ok: true, args: fn() };
  } catch (err) {
    return { ok: false, message: (err as Error).message };
  }
}

const VALIDATE_USAGE = 'usage: marrow validate <file...> [--json] [--no-icons] [--no-geometry] [--packs <dir>] [--config <file.yaml>]';

/**
 * Schema + references, then — unless --no-geometry — the same layout and
 * geometry lint a build runs, so validate rejects exactly what build would.
 */
async function cmdValidate(rest: string[]): Promise<number> {
  const parsed = safeParseArgs(() =>
    parseArgs({
      args: rest,
      options: {
        json: { type: 'boolean', default: false },
        'no-icons': { type: 'boolean', default: false },
        'no-geometry': { type: 'boolean', default: false },
        packs: { type: 'string' },
        config: { type: 'string' },
      },
      allowPositionals: true,
    }),
  );
  if (!parsed.ok) {
    console.error(`${parsed.message}\n\n${VALIDATE_USAGE}`);
    return 2;
  }
  const { values, positionals: files } = parsed.args;
  if (files.length === 0) {
    console.error(VALIDATE_USAGE);
    return 2;
  }
  // build-wide density/scale defaults change the layout, so geometry honours them
  const defaults = values['no-geometry'] ? undefined : globalConfig(values.config).defaults;

  let icons;
  if (!values['no-icons']) {
    const packs = loadIconCatalog(values.packs);
    if (packs.error) {
      console.error(packs.error);
      return 2;
    }
    for (const problem of packs.catalog.problems) {
      console.error(`warning: ${problem}`);
    }
    if (packs.catalog.size > 0) {
      icons = packs.catalog;
    } else {
      console.error('warning: no icon packs found — icon ids were NOT checked (use --packs <dir>)');
    }
  }

  const reports: JsonReport[] = [];
  const pretty: string[] = [];
  for (const file of files) {
    let source: string;
    try {
      source = readFileSync(file, 'utf8');
    } catch (err) {
      console.error(`cannot read ${file}: ${(err as Error).message}`);
      return 2;
    }
    const result = validateSource(source, icons ? { icons } : {});
    const diagnostics = [...result.diagnostics];
    if (!values['no-geometry'] && result.topology && !hasErrors(diagnostics)) {
      diagnostics.push(...(await geometryDiagnostics(result.topology, defaults)));
    }
    reports.push(toJsonReport(diagnostics, file));
    if (!values.json) {
      pretty.push(formatPretty(diagnostics, { color: process.stdout.isTTY ?? false, filename: file }));
    }
  }

  if (values.json) {
    console.log(JSON.stringify(reports.length === 1 ? reports[0] : reports, null, 2));
  } else {
    console.log(pretty.join('\n\n'));
  }
  return reports.every((r) => r.valid) ? 0 : 1;
}

/** Lay out every page the build would emit and report L1 defects (MRW-E018)
 *  and the size cap (MRW-E019) as diagnostics. Icons are not needed: nothing renders. */
async function geometryDiagnostics(topology: Topology, defaults: BuildOptions['defaults']): Promise<Diagnostic[]> {
  try {
    const builder = createSiteBuilder(topology, { icons: new IconCatalog(), ...(defaults !== undefined ? { defaults } : {}) });
    return (await builder.geometryDefects()).map((e) =>
      diag('MRW-E018', { path: '', message: `${e.summary}; ${e.detail}`, hint: e.remedy }),
    );
  } catch (err) {
    if (err instanceof TopologyTooLargeError) return [diag('MRW-E019', { path: '', message: err.summary, hint: err.remedy })];
    throw err;
  }
}

async function cmdBuild(rest: string[]): Promise<number> {
  const parsed = safeParseArgs(() =>
    parseArgs({
      args: rest,
      options: {
        out: { type: 'string', short: 'o' },
        packs: { type: 'string' },
        single: { type: 'boolean', default: false },
        redact: { type: 'boolean', default: false },
        config: { type: 'string' },
        chrome: { type: 'string' },
      },
      allowPositionals: true,
    }),
  );
  if (!parsed.ok) {
    console.error(
      `${parsed.message}\n\nusage: marrow build <file> [-o <out>] [--single] [--chrome minimal|full] [--packs <dir>] [--config <file.yaml>]`,
    );
    return 2;
  }
  const { values, positionals } = parsed.args;
  const file = positionals[0];
  if (!file || positionals.length > 1) {
    console.error('usage: marrow build <file> [-o <out.html>]');
    return 2;
  }
  let source: string;
  try {
    source = readFileSync(file, 'utf8');
  } catch (err) {
    console.error(`cannot read ${file}: ${(err as Error).message}`);
    return 2;
  }
  const packs = loadIconCatalog(values.packs);
  if (packs.error) {
    console.error(packs.error);
    return 2;
  }
  for (const problem of packs.catalog.problems) console.error(`warning: ${problem}`);
  if (packs.catalog.size === 0) {
    console.error('error: no icon packs found — a build needs the icon library (use --packs <dir>)');
    return 2;
  }

  const result = validateSource(source, { icons: packs.catalog });
  if (!result.topology) {
    console.error(formatPretty(result.diagnostics, { color: process.stderr.isTTY ?? false, filename: file }));
    return 1;
  }
  for (const d of result.diagnostics) {
    console.error(`warning: ${d.code} ${d.path} — ${d.message}`);
  }

  const baseName = basename(file).replace(/\.ya?ml$/i, '');
  try {
    const builder = createSiteBuilder(result.topology, {
      icons: packs.catalog,
      ...globalConfig(values.config),
      ...(values.single ? { shape: 'single' as const } : {}),
      ...(values.redact ? { redact: true } : {}),
      ...(values.chrome === 'minimal' || values.chrome === 'full' ? { chrome: values.chrome } : {}),
    });
    if (builder.plan.mode === 'site') {
      const outDir = values.out ?? join('output', `${baseName}-site`);
      const site = await builder.buildAll();
      let bytes = 0;
      for (const [rel, content] of site.files) {
        const full = join(outDir, rel);
        mkdirSync(dirname(full), { recursive: true });
        writeFileSync(full, content);
        bytes += Buffer.byteLength(content);
      }
      const maxNodes = Math.max(...site.pageStats.map((p) => p.nodes));
      console.log(
        `built site ${outDir}/ — ${site.files.size} files (${site.plan.zonePages.length} zone pages, ` +
          `${site.plan.devicePages.length} device pages), ${Math.round(bytes / 1024)} KB total, ` +
          `max ${maxNodes} nodes/page — open ${join(outDir, 'index.html')}`,
      );
      return 0;
    }
    const outPath = values.out ?? join('output', `${baseName}.html`);
    const built = (await builder.buildPage('index.html'))!;
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, built.content);
    const kb = Math.round(Buffer.byteLength(built.content) / 1024);
    console.log(
      `built ${outPath} — ${built.scene!.nodes.length} nodes, ${built.scene!.edges.length} edges, ${kb} KB, lint clean` +
        (built.lint!.l3.length ? ` (${built.lint!.l3.length} advisories)` : ''),
    );
    return 0;
  } catch (err) {
    console.error(`build failed: ${(err as Error).message}`);
    return 1;
  }
}

function cmdAdd(rest: string[]): number {
  const parsed = safeParseArgs(() =>
    parseArgs({
      args: rest,
      options: {
        out: { type: 'string', short: 'o' },
      },
      allowPositionals: true,
    }),
  );
  if (!parsed.ok) {
    console.error(`${parsed.message}\n\nusage: marrow add <component...> [--out <dir>]`);
    return 2;
  }
  const { values, positionals: components } = parsed.args;
  if (components.length === 0) {
    console.error('usage: marrow add <component...> [--out <dir>]');
    return 2;
  }

  const outDir = values.out ?? join('src', 'components', 'marrow');
  // The root registry.json is the canonical catalog; docs/public/r/ is the docs
  // site's published copy of the same file.
  const registryCandidates = ['registry.json', join('docs', 'public', 'r', 'registry.json')];
  const registryJsonPath = registryCandidates.find((p) => existsSync(p));
  if (registryJsonPath === undefined) {
    console.error(
      `error: registry catalog not found (looked for ${registryCandidates.join(', ')}) — run npm run registry:build inside the Marrow repository; outside it, use npx shadcn add https://marrowdiagram.vercel.app/r/<item>.json`,
    );
    return 2;
  }

  let catalog: {
    items: Array<{
      name: string;
      registryDependencies?: string[];
      files: Array<{ path: string; content: string; target?: string }>;
    }>;
  };
  try {
    catalog = JSON.parse(readFileSync(registryJsonPath, 'utf8'));
  } catch (err) {
    console.error(`error reading registry catalog: ${(err as Error).message}`);
    return 2;
  }

  const itemMap = new Map(catalog.items.map((it) => [it.name, it]));
  const writtenFiles = new Set<string>();

  const extractDepSlug = (dep: string): string => {
    const urlMatch = /\/r\/([a-z0-9-]+)\.json$/i.exec(dep);
    if (urlMatch) return urlMatch[1]!;
    if (dep.startsWith('@marrow/')) return dep.slice('@marrow/'.length);
    return dep;
  };

  for (const name of components) {
    const rootItem = itemMap.get(name);
    if (!rootItem) {
      console.error(
        `error: unknown component "${name}". Available components:\n  ${catalog.items.map((i) => i.name).join(', ')}`,
      );
      return 1;
    }
    if ((rootItem.files ?? []).length === 0 && (rootItem.registryDependencies ?? []).length === 0) {
      console.log(
        `ℹ "${name}" contains CSS theme variables only (no source files) — apply it with: npx shadcn@latest add https://marrowdiagram.vercel.app/r/${name}.json`,
      );
      continue;
    }

    const order: string[] = [];
    const visited = new Set<string>();
    const walk = (slug: string) => {
      if (visited.has(slug)) return;
      visited.add(slug);
      const node = itemMap.get(slug);
      if (!node) return;
      for (const rawDep of node.registryDependencies ?? []) {
        walk(extractDepSlug(rawDep));
      }
      order.push(slug);
    };
    walk(name);

    for (const slug of order) {
      const node = itemMap.get(slug);
      for (const file of node?.files ?? []) {
        const fileName = basename(file.path);
        const targetPath = join(outDir, fileName);
        if (writtenFiles.has(targetPath)) continue;
        writtenFiles.add(targetPath);
        mkdirSync(dirname(targetPath), { recursive: true });
        writeFileSync(targetPath, file.content);
        console.log(`✔ added ${slug} to ${targetPath}`);
      }
    }
  }
  return 0;
}

async function cmdServe(rest: string[]): Promise<number> {
  const parsed = safeParseArgs(() =>
    parseArgs({
      args: rest,
      options: {
        port: { type: 'string' },
        host: { type: 'string', default: '127.0.0.1' },
        packs: { type: 'string' },
        config: { type: 'string' },
      },
      allowPositionals: true,
    }),
  );
  if (!parsed.ok) {
    console.error(`${parsed.message}\n\nusage: marrow serve <file-or-dir> [--port <n>] [--host <addr>]`);
    return 2;
  }
  const { values, positionals } = parsed.args;
  // No target given → the conventional authoring directory, so a bare
  // `marrow serve` (and `npm run dev`) works in any standard checkout.
  const input = positionals[0] ?? (existsSync('input') ? 'input' : undefined);
  if (input === undefined) {
    console.error('usage: marrow serve [file-or-dir] [--port <n>]   (defaults to ./input)');
    return 2;
  }
  const packs = loadIconCatalog(values.packs);
  if (packs.error) {
    console.error(packs.error);
    return 2;
  }
  for (const problem of packs.catalog.problems) console.error(`warning: ${problem}`);
  const { serve } = await import('@marrow/server');
  const configFile = values.config ?? (existsSync('marrow.config.yaml') ? 'marrow.config.yaml' : undefined);
  try {
    const running = await serve({
      input,
      icons: packs.catalog,
      configFile,
      configLoader: () => globalConfig(configFile),
      ...globalConfig(configFile),
      port: Number(values.port) || 5200,
      portExplicit: values.port !== undefined,
      host: values.host ?? '127.0.0.1',
    });
    const modeNote = running.mode() === 'site' ? 'multi-page site — zone/device pages + inventory served live' : 'single page';
    console.log(`marrow serve — ${running.url} (current: ${running.currentFile()}, ${modeNote})`);
    if (values.host === '0.0.0.0') {
      console.log('bound to all interfaces — reachable from your network at this machine’s IP');
    }
    console.log('watching for YAML changes; the browser reloads itself. Ctrl-C to stop.');
    await new Promise(() => {}); // run until killed
    return 0;
  } catch (err) {
    console.error(`serve failed: ${(err as Error).message}`);
    return 2;
  }
}

function cmdImport(rest: string[]): number {
  const parsed = safeParseArgs(() =>
    parseArgs({
      args: rest,
      options: {
        out: { type: 'string', short: 'o' },
        packs: { type: 'string' },
      },
      allowPositionals: true,
    }),
  );
  if (!parsed.ok) {
    console.error(`${parsed.message}\n\nusage: marrow import <v1-file> [-o <out.yaml>]`);
    return 2;
  }
  const { values, positionals } = parsed.args;
  const file = positionals[0];
  if (!file) {
    console.error('usage: marrow import <v1-file> [-o <out.yaml>]');
    return 2;
  }
  let source: string;
  try {
    source = readFileSync(file, 'utf8');
  } catch (err) {
    console.error(`cannot read ${file}: ${(err as Error).message}`);
    return 2;
  }
  try {
    const result = importV1(source);
    const outPath = values.out ?? join('input', basename(file).replace(/\.ya?ml$/i, '') + '.v2.yaml');
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, result.yaml);
    console.log(`imported ${outPath} — ${result.devices} devices, ${result.links} links, ${result.zones} zones`);
    for (const note of result.notes) console.error(`note: ${note}`);
    // immediately validate the conversion so icon typos etc. surface with hints
    const packs = loadIconCatalog(values.packs);
    for (const problem of packs.catalog.problems) console.error(`warning: ${problem}`);
    const validation = validateSource(result.yaml, packs.catalog.size > 0 ? { icons: packs.catalog } : {});
    console.log(formatPretty(validation.diagnostics, { color: process.stdout.isTTY ?? false, filename: outPath }));
    return validation.valid ? 0 : 1;
  } catch (err) {
    console.error(`import failed: ${(err as Error).message}`);
    return 1;
  }
}

async function cmdSnapshot(rest: string[]): Promise<number> {
  const parsed = safeParseArgs(() =>
    parseArgs({
      args: rest,
      options: {
        out: { type: 'string', short: 'o' },
        focus: { type: 'string' },
        theme: { type: 'string' },
        redact: { type: 'boolean', default: false },
        width: { type: 'string', default: '1440' },
        height: { type: 'string', default: '900' },
        json: { type: 'boolean', default: false },
        packs: { type: 'string' },
        config: { type: 'string' },
      },
      allowPositionals: true,
    }),
  );
  if (!parsed.ok) {
    console.error(`${parsed.message}\n\nusage: marrow snapshot <file> [-o <out.png>] [--focus <device-id>]`);
    return 2;
  }
  const { values, positionals } = parsed.args;
  const file = positionals[0];
  if (!file) {
    console.error('usage: marrow snapshot <file> [-o <out.png>]');
    return 2;
  }
  let source: string;
  try {
    source = readFileSync(file, 'utf8');
  } catch (err) {
    console.error(`cannot read ${file}: ${(err as Error).message}`);
    return 2;
  }
  const packs = loadIconCatalog(values.packs);
  if (packs.error) {
    console.error(packs.error);
    return 2;
  }
  const result = validateSource(source, { icons: packs.catalog });
  if (!result.topology) {
    console.error(formatPretty(result.diagnostics, { color: process.stderr.isTTY ?? false, filename: file }));
    return 1;
  }
  if (values.theme === 'dark' || values.theme === 'light') result.topology.theme = values.theme;

  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    console.error('snapshot needs playwright — install it with: npm i -D playwright && npx playwright install chromium');
    return 2;
  }

  try {
    // a snapshot is always one page: the Single file, whatever the planner would pick
    const builder = createSiteBuilder(result.topology, {
      icons: packs.catalog,
      ...globalConfig(values.config),
      ...(values.redact ? { redact: true } : {}),
      shape: 'single',
    });
    const built = (await builder.buildPage('index.html'))!;
    const scene = built.scene!;
    const outPath = values.out ?? join('output', basename(file).replace(/\.ya?ml$/i, '') + '.png');
    mkdirSync(dirname(outPath), { recursive: true });

    let browser;
    try {
      browser = await chromium.launch();
    } catch (launchErr) {
      // Fallback: try system Chrome if Playwright's bundled Chromium is not installed
      try {
        browser = await chromium.launch({ channel: 'chrome' });
      } catch {
        console.error(
          `snapshot needs Chromium: ${(launchErr as Error).message}\n` +
            `Run 'npx playwright install chromium' or ensure Google Chrome is installed.`,
        );
        return 2;
      }
    }

    const page = await browser.newPage({
      viewport: { width: Number(values.width) || 1440, height: Number(values.height) || 900 },
      reducedMotion: 'reduce',
    });
    const hash = values.focus ? `#d=${encodeURIComponent(values.focus)}` : '';
    const dataUri = `data:text/html;charset=utf-8;base64,${Buffer.from(built.content).toString('base64')}`;
    await page.goto(`${dataUri}${hash}`);
    try {
      await page.waitForFunction('window.__MARROW_READY__ === true', { timeout: 15000 });
    } catch {
      console.error('warning: the diagram did not report ready within 15 s — the snapshot may be incomplete');
      await page.waitForTimeout(values.focus ? 1100 : 450);
    }
    await page.screenshot({ path: outPath });
    await browser.close();

    const summary = {
      file,
      png: outPath,
      nodes: scene.nodes.length,
      edges: scene.edges.length,
      size: scene.size,
      advisories: built.lint!.l3.map((i) => i.message),
    };
    if (values.json) console.log(JSON.stringify(summary, null, 2));
    else console.log(`snapshot ${outPath} — ${summary.nodes} nodes, ${summary.edges} edges`);
    return 0;
  } catch (err) {
    console.error(`snapshot failed: ${(err as Error).message}`);
    return 1;
  }
}

async function cmdIcons(rest: string[]): Promise<number> {
  const [sub, ...subRest] = rest;
  const parsed = safeParseArgs(() =>
    parseArgs({
      args: subRest,
      options: {
        json: { type: 'boolean', default: false },
        packs: { type: 'string' },
        max: { type: 'string', default: '20' },
        yes: { type: 'boolean', default: false },
      },
      allowPositionals: true,
    }),
  );
  if (!parsed.ok) {
    console.error(`${parsed.message}\n\nusage: marrow icons <search|packs|fetch|index> [--json] [--max <n>] [--yes] [--packs <dir>]`);
    return 2;
  }
  const { values, positionals } = parsed.args;
  if (sub === 'fetch') return cmdIconsFetch(positionals, values.yes ?? false, values.packs);
  if (sub === 'index') return cmdIconsIndex(positionals, values.packs);
  const packs = loadIconCatalog(values.packs);
  if (packs.error) {
    console.error(packs.error);
    return 2;
  }
  for (const problem of packs.catalog.problems) {
    console.error(`warning: ${problem}`);
  }
  const catalog = packs.catalog;
  switch (sub) {
    case 'search': {
      if (positionals.length === 0) {
        console.error('usage: marrow icons search <query...> [--json] [--max <n>]');
        return 2;
      }
      const max = Number.parseInt(values.max ?? '20', 10);
      const limit = Number.isNaN(max) || max <= 0 ? 20 : max;

      const isMultiQuery = positionals.length > 1 && (values.json || positionals.some((p) => /\s/.test(p)));
      if (isMultiQuery) {
        const batchResults: Record<string, import('@marrow/icons').SearchResult[]> = {};
        for (const q of positionals) {
          const trimmed = q.trim();
          if (!trimmed) continue;
          batchResults[trimmed] = catalog.search(trimmed, limit);
        }
        if (values.json) {
          console.log(JSON.stringify(batchResults, null, 2));
        } else {
          for (const [q, hits] of Object.entries(batchResults)) {
            console.log(`\n# Results for "${q}" (${hits.length} matches):`);
            if (hits.length === 0) {
              console.log('  (no matching icons)');
            } else {
              for (const r of hits) console.log(`  ${r.id}  —  ${r.title} (${r.category})`);
            }
          }
        }
        return 0;
      }

      const query = positionals.join(' ').trim();
      const results = catalog.search(query, limit);
      if (values.json) {
        console.log(JSON.stringify(results, null, 2));
      } else if (results.length === 0) {
        console.log(`no icons match "${query}" (catalog: ${catalog.size} icons)`);
      } else {
        for (const r of results) console.log(`${r.id}  —  ${r.title} (${r.category})`);
      }
      return 0;
    }
    case 'packs': {
      console.log(`packs root: ${packs.root ?? '(none found)'}`);
      console.log(`icons loaded: ${catalog.size}`);
      return 0;
    }
    default:
      console.error('usage: marrow icons <search|packs|fetch|index>');
      return 2;
  }
}

async function cmdIconsIndex(positionals: string[], packsFlag: string | undefined): Promise<number> {
  const { indexIconPacks } = await import('@marrow/icons');
  const packsRoot = resolvePacksRoot(packsFlag);
  const targetPack = positionals[0];
  const results = indexIconPacks(packsRoot, targetPack);
  if (results.length === 0) {
    console.error(`no icon packs with svg/ directory found in ${packsRoot}`);
    return 1;
  }
  for (const r of results) {
    console.log(`indexed pack "${r.pack}" (${r.count} icons) → ${r.manifestPath}`);
  }
  return 0;
}

/**
 * Download vendor icon packs from their OFFICIAL sources (icon-sources.json).
 * These packs are never redistributed with the repo — each user fetches them
 * from the vendor's servers under the vendor's terms, after consenting.
 */
async function cmdIconsFetch(requested: string[], yes: boolean, packsFlag: string | undefined): Promise<number> {
  const { fetchPack } = await import('@marrow/icons');
  const packsRoot = resolvePacksRoot(packsFlag);
  const sourcesPath = join(dirname(packsRoot), 'icon-sources.json');
  let sources: import('@marrow/icons').IconSourceMap;
  try {
    const raw = JSON.parse(readFileSync(sourcesPath, 'utf8')) as Record<string, unknown>;
    delete raw['$comment'];
    sources = raw as import('@marrow/icons').IconSourceMap;
  } catch (err) {
    console.error(`cannot read ${sourcesPath}: ${(err as Error).message}`);
    return 2;
  }

  const targets = requested.length > 0 ? requested : Object.keys(sources);
  for (const t of targets) {
    if (!sources[t]) {
      console.error(`unknown pack "${t}" — fetchable packs: ${Object.keys(sources).join(', ')}`);
      return 2;
    }
  }

  console.log('The following icon packs will be downloaded from their vendors:');
  for (const t of targets) {
    console.log(`\n  ${t} — ${sources[t]!.title}`);
    console.log(`    ${sources[t]!.license}`);
    console.log(`    terms: ${sources[t]!.licenseUrl}`);
  }
  console.log('');
  if (!yes) {
    if (!process.stdin.isTTY) {
      console.error('not a terminal — pass --yes to consent to the downloads non-interactively');
      return 2;
    }
    const { createInterface } = await import('node:readline/promises');
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = (await rl.question('Download from these official sources? [y/N] ')).trim().toLowerCase();
    rl.close();
    if (answer !== 'y' && answer !== 'yes') {
      console.log('aborted — nothing downloaded');
      return 2;
    }
  }

  mkdirSync(packsRoot, { recursive: true });
  let failures = 0;
  for (const t of targets) {
    try {
      const result = await fetchPack(t, sources[t]!, packsRoot, (m) => console.log(`  [${t}] ${m}`));
      console.log(`✔ ${t}: ${result.icons} icons installed → ${join(packsRoot, t)}`);
    } catch (err) {
      failures++;
      console.error(`✖ ${t}: ${(err as Error).message}`);
    }
  }
  if (failures === 0) console.log('\ndone — verify with `marrow icons search <keyword>`');
  return failures === 0 ? 0 : 2;
}

/** The icon-packs dir the fetcher installs into (mirrors loadIconCatalog's walk). */
function resolvePacksRoot(explicit?: string): string {
  if (explicit) return explicit;
  const found = loadIconCatalog(undefined).root;
  return found ?? join(process.cwd(), 'icon-packs');
}

const SHARE_USAGE =
  'usage: marrow share <file> [--public] [--author <name>] [--server <url>] [--json] [--packs <dir>]';

async function cmdShare(rest: string[]): Promise<number> {
  const parsed = safeParseArgs(() =>
    parseArgs({
      args: rest,
      options: {
        public: { type: 'boolean', default: false },
        author: { type: 'string' },
        server: { type: 'string' },
        json: { type: 'boolean', default: false },
        packs: { type: 'string' },
      },
      allowPositionals: true,
    }),
  );
  if (!parsed.ok) {
    console.error(`${parsed.message}\n\n${SHARE_USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed.args;
  const file = positionals[0];
  if (!file || positionals.length > 1) {
    console.error(SHARE_USAGE);
    return 2;
  }

  let source: string;
  try {
    source = readFileSync(file, 'utf8');
  } catch (err) {
    console.error(`cannot read ${file}: ${(err as Error).message}`);
    return 2;
  }

  const packs = loadIconCatalog(values.packs);
  if (packs.error) {
    console.error(packs.error);
    return 2;
  }
  const local = validateSource(source, packs.catalog.size > 0 ? { icons: packs.catalog } : {});
  if (!local.topology || hasErrors(local.diagnostics)) {
    if (values.json) {
      console.log(JSON.stringify(toJsonReport(local.diagnostics, file), null, 2));
    } else {
      console.error(formatPretty(local.diagnostics, { color: process.stderr.isTTY ?? false, filename: file }));
    }
    return 1;
  }

  const baseUrl = (values.server || process.env['MARROW_SHARE_URL'] || 'https://marrowdiagram.vercel.app').replace(
    /\/+$/,
    '',
  );

  try {
    const res = await fetch(`${baseUrl}/api/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'marrow-cli' },
      body: JSON.stringify({
        yaml: source,
        author: values.author,
        listed: Boolean(values.public),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      id?: string;
      url?: string;
      rawUrl?: string;
      meta?: Record<string, unknown>;
    };

    if (!res.ok || !data.ok || !data.url) {
      console.error(`share failed (${res.status}): ${data.error || 'unexpected server response'}`);
      return 1;
    }

    if (values.json) {
      console.log(JSON.stringify(data, null, 2));
    } else {
      console.log(`✔ shared ${file} (${values.public ? 'public gallery' : 'unlisted link'})`);
      console.log(`  view:  ${data.url}`);
      if (data.rawUrl) console.log(`  embed: ${data.rawUrl}#chrome=minimal`);
    }
    return 0;
  } catch (err) {
    console.error(`share failed: ${(err as Error).message}`);
    return 2;
  }
}

process.exit(await main(process.argv.slice(2)));
