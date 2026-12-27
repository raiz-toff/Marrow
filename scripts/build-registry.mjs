#!/usr/bin/env node
// Builds the shadcn-compatible registry from packages/ui/src — the single
// source of the Marrow UI components. Consumers COPY these files into their
// codebase, so every item must be self-contained: a component may import only
// allowed npm packages, sibling components (shipped in the same item), and
// ../lib/utils.js (shipped as ./topology-types.js, which itself may import only
// UTILS_PACKAGES). Anything else fails loudly.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

/** npm packages a copied component may import (react is a peer of every host). */
const PEER_PACKAGES = new Set(['react', 'react-dom']);

/** npm packages lib/utils.ts (topology-types.ts) may import — added to every item that ships it. */
const UTILS_PACKAGES = ['clsx', 'tailwind-merge'];

const UTILS_SPECIFIER = '../lib/utils.js';
const TYPES_SPECIFIER = './topology-types';

const TYPES_FILE = {
  path: 'ui/topology-types.ts',
  type: 'registry:component',
  target: 'components/marrow/topology-types.ts',
};

const MARROW_THEME_ITEM = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'theme',
  type: 'registry:theme',
  title: 'Marrow Base-Rhea Neutral Theme',
  description:
    'Marrow shadcn/ui theme (preset b4iTlAlqi: base-rhea, pure OKLCH neutral, small 0.45rem radius, Inter).',
  files: [],
  cssVars: {
    theme: {
      '--font-heading': 'var(--font-sans)',
    },
    light: {
      background: 'oklch(1 0 0)',
      foreground: 'oklch(0.145 0 0)',
      card: 'oklch(1 0 0)',
      'card-foreground': 'oklch(0.145 0 0)',
      popover: 'oklch(1 0 0)',
      'popover-foreground': 'oklch(0.145 0 0)',
      primary: 'oklch(0.205 0 0)',
      'primary-foreground': 'oklch(0.985 0 0)',
      secondary: 'oklch(0.97 0 0)',
      'secondary-foreground': 'oklch(0.205 0 0)',
      muted: 'oklch(0.97 0 0)',
      'muted-foreground': 'oklch(0.556 0 0)',
      accent: 'oklch(0.97 0 0)',
      'accent-foreground': 'oklch(0.205 0 0)',
      destructive: 'oklch(0.577 0.245 27.325)',
      border: 'oklch(0.922 0 0)',
      input: 'oklch(0.922 0 0)',
      ring: 'oklch(0.708 0 0)',
      'chart-1': 'oklch(0.808 0.114 19.571)',
      'chart-2': 'oklch(0.637 0.237 25.331)',
      'chart-3': 'oklch(0.577 0.245 27.325)',
      'chart-4': 'oklch(0.505 0.213 27.518)',
      'chart-5': 'oklch(0.444 0.177 26.899)',
      radius: '0.45rem',
      sidebar: 'oklch(0.985 0 0)',
      'sidebar-foreground': 'oklch(0.145 0 0)',
      'sidebar-primary': 'oklch(0.205 0 0)',
      'sidebar-primary-foreground': 'oklch(0.985 0 0)',
      'sidebar-accent': 'oklch(0.97 0 0)',
      'sidebar-accent-foreground': 'oklch(0.205 0 0)',
      'sidebar-border': 'oklch(0.922 0 0)',
      'sidebar-ring': 'oklch(0.708 0 0)',
    },
    dark: {
      background: 'oklch(0.145 0 0)',
      foreground: 'oklch(0.985 0 0)',
      card: 'oklch(0.205 0 0)',
      'card-foreground': 'oklch(0.985 0 0)',
      popover: 'oklch(0.205 0 0)',
      'popover-foreground': 'oklch(0.985 0 0)',
      primary: 'oklch(0.922 0 0)',
      'primary-foreground': 'oklch(0.205 0 0)',
      secondary: 'oklch(0.269 0 0)',
      'secondary-foreground': 'oklch(0.985 0 0)',
      muted: 'oklch(0.269 0 0)',
      'muted-foreground': 'oklch(0.708 0 0)',
      accent: 'oklch(0.269 0 0)',
      'accent-foreground': 'oklch(0.985 0 0)',
      destructive: 'oklch(0.704 0.191 22.216)',
      border: 'oklch(1 0 0 / 10%)',
      input: 'oklch(1 0 0 / 15%)',
      ring: 'oklch(0.556 0 0)',
      'chart-1': 'oklch(0.808 0.114 19.571)',
      'chart-2': 'oklch(0.637 0.237 25.331)',
      'chart-3': 'oklch(0.577 0.245 27.325)',
      'chart-4': 'oklch(0.505 0.213 27.518)',
      'chart-5': 'oklch(0.444 0.177 26.899)',
      sidebar: 'oklch(0.205 0 0)',
      'sidebar-foreground': 'oklch(0.985 0 0)',
      'sidebar-primary': 'oklch(0.488 0.243 264.376)',
      'sidebar-primary-foreground': 'oklch(0.985 0 0)',
      'sidebar-accent': 'oklch(0.269 0 0)',
      'sidebar-accent-foreground': 'oklch(0.985 0 0)',
      'sidebar-border': 'oklch(1 0 0 / 10%)',
      'sidebar-ring': 'oklch(0.556 0 0)',
    },
  },
};

// Registry items for Marrow UI (shadcn / React / Next.js TSX). `name` is both
// the public URL id (/r/<name>.json) and the source file
// packages/ui/src/components/<name>.tsx.
const REGISTRY_ITEMS = [
  {
    name: 'topology-canvas',
    type: 'registry:ui',
    title: 'Marrow Diagram Embed',
    description:
      'Component to embed interactive HTML diagrams compiled by Marrow with live theme synchronization, fullscreen, and kiosk modes.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'cable-badge',
    type: 'registry:ui',
    title: 'Cable & Link Badge',
    description:
      'Network cable and link mode visualizer (trunk, routed, tunnel, LAG) with media kind and optional traffic flow animation.',
    dependencies: [],
  },
  {
    name: 'device-link',
    type: 'registry:ui',
    title: 'Device Link & Micro-Topology',
    description:
      'Compact, inline network link component for rendering peer-to-peer device interconnections without canvas or iframe overhead.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'vlan-badge',
    type: 'registry:ui',
    title: 'VLAN Badge & Network Table',
    description:
      'Color-coded VLAN pill and multi-segment network subnet table aligned with Marrow declarative `networks:` blocks.',
    dependencies: [],
  },
  {
    name: 'device-card',
    type: 'registry:ui',
    title: 'Curated Device & Hypervisor Card',
    description:
      'Hardware, routing, and workload dossier card for documenting servers, hypervisors, switches, and routers in MDX or React apps.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'port-strip',
    type: 'registry:ui',
    title: 'Switch & Patch Panel Port Strip',
    description:
      'Visual RJ45 and SFP+ switch faceplate strip with per-port VLAN colors, trunk indicators, PoE status, and neighbor labels.',
    dependencies: ['@phosphor-icons/react'],
  },
];

const IMPORT_RE =
  /\b(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/g;

function importSpecifiers(source) {
  return [...source.matchAll(IMPORT_RE)].map((m) => m[1] ?? m[2]);
}

function packageName(specifier) {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

/**
 * Assemble every registry item (with inlined, import-rewritten file contents)
 * from packages/ui/src. Pure: reads sources, writes nothing.
 */
export function buildRegistryItems(rootDir = DEFAULT_ROOT) {
  const srcDir = join(rootDir, 'packages', 'ui', 'src');
  const read = (path) => {
    if (!existsSync(path)) throw new Error(`Registry source not found: ${path}`);
    return readFileSync(path, 'utf8');
  };

  const typesContent = read(join(srcDir, 'lib', 'utils.ts'));
  const typesImports = importSpecifiers(typesContent).filter((s) => !UTILS_PACKAGES.includes(s));
  if (typesImports.length > 0) {
    throw new Error(
      `packages/ui/src/lib/utils.ts may import only ${UTILS_PACKAGES.join(', ')} (ships as topology-types.ts); found: ${typesImports.join(', ')}`,
    );
  }

  /** Read one component, validate and rewrite its imports. */
  const loadComponent = (name, allowedPackages) => {
    const sourcePath = join(srcDir, 'components', `${name}.tsx`);
    const siblings = [];
    let usesTypes = false;
    const content = read(sourcePath).replace(IMPORT_RE, (match, from, dynamic) => {
      const spec = from ?? dynamic;
      if (spec === UTILS_SPECIFIER) {
        usesTypes = true;
        return match.replace(spec, TYPES_SPECIFIER);
      }
      const sibling = /^\.\/([a-z0-9-]+)\.js$/.exec(spec);
      if (sibling) {
        siblings.push(sibling[1]);
        return match.replace(spec, `./${sibling[1]}`);
      }
      if (!spec.startsWith('.') && !spec.startsWith('@marrow/')) {
        const pkg = packageName(spec);
        if (PEER_PACKAGES.has(pkg) || allowedPackages.has(pkg)) return match;
        throw new Error(
          `${sourcePath}: imports "${spec}" which is not in the item's dependencies (${[...allowedPackages].join(', ') || 'none'})`,
        );
      }
      throw new Error(
        `${sourcePath}: imports "${spec}" — copied registry files must be self-contained ` +
          `(allowed: npm dependencies, ./<sibling>.js, ${UTILS_SPECIFIER})`,
      );
    });
    return { content, siblings, usesTypes };
  };

  const uiItems = REGISTRY_ITEMS.map((item) => {
    const allowedPackages = new Set(item.dependencies ?? []);
    const order = [];
    const loaded = new Map();
    const visit = (name) => {
      if (loaded.has(name)) return;
      const component = loadComponent(name, allowedPackages);
      loaded.set(name, component);
      for (const sibling of component.siblings) visit(sibling);
      order.push(name); // dependencies before dependents
    };
    visit(item.name);

    const files = [];
    const dependencies = [...(item.dependencies ?? [])];
    if ([...loaded.values()].some((c) => c.usesTypes)) {
      files.push({ ...TYPES_FILE, content: typesContent });
      for (const pkg of UTILS_PACKAGES) if (!dependencies.includes(pkg)) dependencies.push(pkg);
    }
    for (const name of order) {
      files.push({
        path: `ui/${name}.tsx`,
        type: 'registry:ui',
        target: `components/marrow/${name}.tsx`,
        content: loaded.get(name).content,
      });
    }

    return {
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      ...item,
      dependencies,
      files,
    };
  });

  return [MARROW_THEME_ITEM, ...uiItems];
}

/** Write registry.json and the docs/public/r endpoints. */
export function writeRegistry(rootDir = DEFAULT_ROOT) {
  const builtItems = buildRegistryItems(rootDir);
  const publicDir = join(rootDir, 'docs', 'public', 'r');
  mkdirSync(publicDir, { recursive: true });

  const registryCatalog = {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'marrow',
    homepage: 'https://marrowdiagram.vercel.app',
    items: builtItems,
  };
  const catalogJson = JSON.stringify(registryCatalog, null, 2);

  // 1. Root registry.json (GitHub registry mode: npx shadcn add raiz-toff/Marrow/<item>; also read by `marrow add`)
  writeFileSync(join(rootDir, 'registry.json'), catalogJson);
  console.log('✔ Generated root registry.json (GitHub registry support)');

  // 2. docs/public/r/registry.json and docs/public/r/index.json
  writeFileSync(join(publicDir, 'registry.json'), catalogJson);
  writeFileSync(join(publicDir, 'index.json'), JSON.stringify(builtItems, null, 2));
  console.log('✔ Generated docs/public/r/registry.json and index.json');

  // 3. Individual docs/public/r/[name].json (/r/styles/<style>/[name].json is a
  //    rewrite to these in docs/next.config.mjs)
  for (const item of builtItems) {
    const itemJson = JSON.stringify(item, null, 2);
    writeFileSync(join(publicDir, `${item.name}.json`), itemJson);
  }
  console.log(`✔ Generated ${builtItems.length} individual component registry endpoints in docs/public/r/`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  writeRegistry();
}
