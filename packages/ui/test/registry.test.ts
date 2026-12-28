import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, test } from 'vitest';
import { buildRegistryItems } from '../../../scripts/build-registry.mjs';

type RegistryFile = { path: string; type: string; target: string; content: string };
type RegistryItem = {
  $schema: string;
  name: string;
  type: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files: RegistryFile[];
  cssVars?: { light: Record<string, string>; dark: Record<string, string> };
};

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const items = buildRegistryItems(ROOT) as RegistryItem[];
const itemByName = new Map(items.map((i) => [i.name, i]));
const codeItems = items.filter((i) => i.files.length > 0);

const specifiers = (source: string) =>
  [
    ...source.matchAll(
      /\b(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
    ),
  ].map((m) => m[1] ?? m[2]);

function extractDepSlug(url: string): string {
  const match = /\/r\/([a-z0-9-]+)\.json$/i.exec(url);
  if (!match) throw new Error(`Invalid registryDependency URL: ${url}`);
  return match[1]!;
}

/** Collect transitive file closure across `registryDependencies` (mimicking `shadcn add` & `marrow add`). */
function collectTransitiveFiles(rootSlug: string): Map<string, RegistryFile> {
  const files = new Map<string, RegistryFile>();
  const visited = new Set<string>();
  const walk = (slug: string) => {
    if (visited.has(slug)) return;
    visited.add(slug);
    const node = itemByName.get(slug);
    expect(node, `Missing registryDependency target "${slug}"`).toBeDefined();
    for (const depUrl of node!.registryDependencies ?? []) {
      walk(extractDepSlug(depUrl));
    }
    for (const f of node!.files) {
      files.set(f.path, f);
    }
  };
  walk(rootSlug);
  return files;
}

describe('shadcn registry assembly (deduplicated registryDependencies)', () => {
  test('ships theme, shared CAD substrates, standalone ports, modules, and rack units', () => {
    expect(items.map((i) => i.name)).toEqual([
      'theme',
      'topology-types',
      'hardware-defs',
      'port-cassette',
      'topology-canvas',
      'rj45-port',
      'sfp-port',
      'qsfp-port',
      'pon-port',
      'console-port',
      'usb-c-port',
      'serial-port',
      'power-port',
      'wireless-port',
      'virtual-port',
      'chassis-frame',
      'drive-bay',
      'patch-panel',
      'switch-unit',
      'firewall-unit',
      'router-unit',
      'server-unit',
      'nas-unit',
      'pdu-unit',
      'ups-unit',
      'rack-elevation',
      'cable-badge',
      'patch-cord',
      'network-link',
      'breakout-harness',
      'lag-bundle',
      'pinout-strip',
      'device-node',
      'access-point',
      'ont-modem',
      'vlan-badge',
      'interface-tag',
      'subnet-bar',
    ]);
    const theme = itemByName.get('theme')!;
    expect(theme.type).toBe('registry:theme');
    expect(theme.cssVars?.light['radius']).toBe('0.45rem');
  });

  test('every code registry item owns strictly 1 file (zero file duplication / overwrite collisions across installs)', () => {
    const seenPaths = new Set<string>();
    for (const item of codeItems) {
      expect(item.$schema).toBe('https://ui.shadcn.com/schema/registry-item.json');
      expect(
        item.files.length,
        `${item.name} must ship only its own file and link siblings via registryDependencies`,
      ).toBe(1);
      const file = item.files[0]!;
      expect(seenPaths.has(file.path), `Duplicate file ${file.path} in registry`).toBe(false);
      seenPaths.add(file.path);
      expect(file.target).toMatch(/^components\/marrow\//);
    }
  });

  test.each(codeItems.map((i) => [i.name, i] as const))(
    '%s resolves all imports cleanly across its registryDependencies closure',
    (name, item) => {
      const closure = collectTransitiveFiles(name);
      const availableLocalSpecs = new Set(
        [...closure.keys()].map(
          (p) => './' + p.replace(/^ui\//, '').replace(/\.tsx?$/, ''),
        ),
      );

      // Collect union of npm dependencies across the transitive closure
      const allowedPkgs = new Set<string>(['react', 'react-dom']);
      const walkDeps = (slug: string, seen = new Set<string>()) => {
        if (seen.has(slug)) return;
        seen.add(slug);
        const node = itemByName.get(slug)!;
        for (const pkg of node.dependencies ?? []) allowedPkgs.add(pkg);
        for (const depUrl of node.registryDependencies ?? []) {
          walkDeps(extractDepSlug(depUrl), seen);
        }
      };
      walkDeps(name);

      for (const file of item.files) {
        for (const spec of specifiers(file.content)) {
          expect(spec, `${file.path} imports ${spec}`).not.toMatch(/^@marrow\//);
          expect(spec, `${file.path} imports ${spec}`).not.toMatch(/^\.\.\//);
          expect(spec, `${file.path} uses .js relative specifier ${spec}`).not.toMatch(
            /^\.\/.*\.js$/,
          );
          if (spec.startsWith('./')) {
            expect(
              availableLocalSpecs.has(spec),
              `${file.path} imports ${spec} without declaring it in registryDependencies`,
            ).toBe(true);
          } else {
            expect([...allowedPkgs]).toContain(spec);
          }
        }
      }
    },
  );

  test('each standalone port closure stays minimal (zero unused port bloat)', () => {
    const rj45Closure = [...collectTransitiveFiles('rj45-port').keys()];
    expect(rj45Closure).toEqual([
      'ui/topology-types.ts',
      'ui/hardware-defs.tsx',
      'ui/port-cassette.tsx',
      'ui/rj45-port.tsx',
    ]);
  });

  describe('rejects sources a copied file could not resolve', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'marrow-registry-'));
    afterAll(() => rmSync(tmp, { recursive: true, force: true }));
    cpSync(join(ROOT, 'packages', 'ui', 'src'), join(tmp, 'packages', 'ui', 'src'), { recursive: true });
    const rj45 = join(tmp, 'packages', 'ui', 'src', 'components', 'rj45-port.tsx');

    test.each([
      ["import { DEVICE_STATUSES } from '@marrow/model';", /self-contained/],
      ["import { x } from '../../model/index.js';", /self-contained/],
      ["import { z } from 'zod';", /not in the item's dependencies/],
      ["import { x } from './unregistered-ghost.js';", /unregistered sibling/],
    ])('%s', (line, error) => {
      writeFileSync(rj45, `${line}\nexport const Rj45Port = () => null;\n`);
      expect(() => buildRegistryItems(tmp)).toThrow(error);
    });
  });
});
