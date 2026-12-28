import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { flattenElementChildren } from '../src/components/hardware-defs.js';
import {
  AccessPoint,
  BlankPanel,
  BreakoutHarness,
  ChassisFrame,
  DeviceNode,
  DriveBay,
  FirewallUnit,
  LagBundle,
  LcmScreenBay,
  NasUnit,
  OntModem,
  PatchPanel,
  PduUnit,
  PortBank,
  PsuModuleBay,
  RackElevation,
  RackSlot,
  Rj45Port,
  RouterUnit,
  ServerUnit,
  SfpPort,
  StatusLedCluster,
  SubnetBar,
  SwitchUnit,
  TwinHalfRackShelf,
  UpsUnit,
  VentGrilleBay,
  VlanBadge,
} from '@marrow/ui';

const COMPONENTS_DIR = fileURLToPath(
  new URL('../src/components', import.meta.url),
);
const DOCS_COMPONENTS_DIR = fileURLToPath(
  new URL('../../../docs/content/docs/ui/(components)', import.meta.url),
);

const CANONICAL_CATEGORIES = new Set([
  'ports',
  'modules',
  'racks',
  'devices',
  'cabling',
  'addressing',
]);

/** Patterns representing fake live NOC/SNMP sensor telemetry (banned in static architectural diagrams). */
const BANNED_LIVE_TELEMETRY_RE =
  /\b\d+(?:\.\d+)?°C\b|[+-]\d+(?:\.\d+)?\s*dBm\b|\b\d+(?:\.\d+)?\s*ms\s+RTT\b|\b\d+d\s+\d+h\b|\b(?:batteryPct|poeWatts|rxSignal|txPower|rxPower|totalLoad)\b|\b\d+\s+clients\b/i;

const componentFiles = readdirSync(COMPONENTS_DIR)
  .filter((f) => f.endsWith('.tsx'))
  .sort();

function walkMdx(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walkMdx(full));
    else if (entry.endsWith('.mdx')) out.push(full);
  }
  return out;
}

const mdxFiles = walkMdx(DOCS_COMPONENTS_DIR);

/** Extract the root hardware `<svg>` block (identified by CAD `<linearGradient` defs, excluding Phosphor icon SVGs). */
function extractHardwareSvg(html: string): string {
  const all = [...html.matchAll(/<svg\b[\s\S]*?<\/svg>/g)].map((m) => m[0]);
  return all.find((s) => s.includes('<linearGradient')) ?? '';
}

describe('@marrow/ui base design & taste contract', () => {
  test.each(componentFiles)(
    '%s obeys certified base-rhea (b4iTlAlqi) component rules',
    (file) => {
      const src = readFileSync(join(COMPONENTS_DIR, file), 'utf8');

      // 1. No lucide-react or runtime Three.js imports in copy-owned UI components
      expect(src).not.toMatch(/from\s+['"]lucide-react['"]/);
      expect(src).not.toMatch(/from\s+['"]three['"]/);

      // 2. No Fumadocs `fd-*` token leaks or custom global `--marrow-*` CSS var assumptions
      expect(src).not.toMatch(/\bfd-[a-z]/);
      expect(src).not.toMatch(/var\(--marrow-/);

      // 3. Minimum 12px (`text-xs`) HTML chrome font size — no arbitrary 8px..11px Tailwind classes
      expect(src).not.toMatch(/\btext-\[(?:8|9|10|11)px\]/);

      // 4. Banned off-palette rainbow/purple/slate classes & visual gimmicks
      expect(src).not.toMatch(
        /\b(?:bg|text|border|ring|from|to)-(?:purple|indigo|violet|fuchsia|slate|emerald|rose|amber|sky|blue|green|red|yellow)-/,
      );
      expect(src).not.toMatch(/\bdrop-shadow/);
      expect(src).not.toMatch(/\banimate-ping\b/);
      expect(src).not.toMatch(/\b-translate-y-/);
      expect(src).not.toMatch(/\brounded-(?:sm|md)\b/);
      expect(src).not.toMatch(/\basChild\b/);

      // 4b. Restrained matte anodized hardware strokes — ban chalky >=24% pale-silver foreground border mixes
      expect(
        src,
        `${file} uses an overly bright >=24% silver border mix (use HW_STROKE / <=22% instead)`,
      ).not.toMatch(
        /color-mix\(in srgb,\s*var\(--foreground\)\s*(?:2[4-9]|[3-9]\d)%,\s*var\(--(?:border|card|muted)\)\)/,
      );

      // 5. Zero fake live NOC telemetry metrics (°C, dBm, RTT, uptime, batteryPct, poeWatts)
      expect(
        src,
        `${file} contains banned live telemetry metrics (keep @marrow/ui strictly declarative/static)`,
      ).not.toMatch(BANNED_LIVE_TELEMETRY_RE);

      // 6. All components forward `className`
      expect(src).toContain('className');
      expect(
        src.includes('cn(') || src.includes('<PortCassette'),
      ).toBe(true);
    },
  );

  test('docs/content/docs/ui/(components) uses strictly the 6 canonical category folders plus the Storefront index.mdx', () => {
    const rootEntries = readdirSync(DOCS_COMPONENTS_DIR);
    const looseMdx = rootEntries.filter((e) => e.endsWith('.mdx'));
    expect(looseMdx).toEqual(['index.mdx']);

    const dirs = rootEntries.filter((e) =>
      statSync(join(DOCS_COMPONENTS_DIR, e)).isDirectory(),
    );
    expect(dirs.length).toBe(6);
    for (const dir of dirs) {
      expect(
        CANONICAL_CATEGORIES.has(dir),
        `Non-canonical UI docs category "${dir}"`,
      ).toBe(true);
      const metaPath = join(DOCS_COMPONENTS_DIR, dir, 'meta.json');
      expect(existsSync(metaPath)).toBe(true);
      const metaJson = JSON.parse(readFileSync(metaPath, 'utf8')) as {
        defaultOpen?: boolean;
        pages?: string[];
      };
      // Prevent sidebar explosion and duplicate child `index` rows
      expect(metaJson.defaultOpen).not.toBe(true);
      expect(metaJson.pages ?? []).not.toContain('index');
      expect(existsSync(join(DOCS_COMPONENTS_DIR, dir, 'index.mdx'))).toBe(true);
    }
    expect(mdxFiles.length).toBeGreaterThanOrEqual(16);
  });

  test.each(mdxFiles.map((f) => [relative(DOCS_COMPONENTS_DIR, f), f] as const))(
    'UI docs page %s enforces full-width storefront layout, short single-line title, zero prose, and zero fake telemetry',
    (_rel, fullPath) => {
      const raw = readFileSync(fullPath, 'utf8');

      // Enforce full: true so empty right-hand TOC never squeezes 19" rack hardware
      expect(raw, `${_rel} must set full: true in frontmatter`).toMatch(
        /^full:\s*true\s*$/m,
      );

      // Enforce crisp <= 20-char storefront product titles so sidebar rows never wrap onto 2 lines
      const titleMatch = /^title:\s*(.+)$/m.exec(raw);
      expect(titleMatch, `${_rel} must have a frontmatter title`).not.toBeNull();
      expect(
        titleMatch![1]!.trim().length,
        `Sidebar title "${titleMatch![1]!.trim()}" in ${_rel} exceeds 20 chars`,
      ).toBeLessThanOrEqual(20);

      // Guard against stray backticks after closing JSX tags outside code props
      expect(
        raw,
        `Stray backtick after closing JSX tag in ${_rel}`,
      ).not.toMatch(/<\/[A-Z][A-Za-z0-9]*>`\s*$/m);

      // Guard against fake live telemetry slop in MDX code specimens & props tables
      expect(
        raw,
        `Banned live telemetry metric in ${_rel}`,
      ).not.toMatch(BANNED_LIVE_TELEMETRY_RE);

      const stripped = raw
        .replace(/^---[\s\S]*?---/, '')
        .replace(/<UiStorefront\s*\/>/g, '')
        .replace(/<ShowcaseGrid[\s\S]*?<\/ShowcaseGrid>/g, '')
        .replace(/<ComponentPreview[\s\S]*?<\/ComponentPreview>/g, '')
        .replace(/```[\s\S]*?```/g, '');

      const leftoverLines = stripped
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(
          (l) =>
            l.length > 0 &&
            !l.startsWith('## ') &&
            !l.startsWith('|'),
        );

      expect(
        leftoverLines,
        `Unexpected prose lines in ${_rel} (keep component docs 100% component-first with zero prose)`,
      ).toEqual([]);
    },
  );

  test('hardware SVG frames enforce pure SVG interiors (zero inner <button>/<div>), colon-free url(#...), linear 96u*U pitch, and roving tabIndex', () => {
    const h = React.createElement;
    const specimens: Array<{
      name: string;
      expectedViewBox?: string;
      element: React.ReactElement;
    }> = [
      {
        name: 'PortBank 2x2',
        element: h(
          PortBank,
          { rows: 2 },
          h(Rj45Port, { label: '1' }),
          h(Rj45Port, { label: '2' }),
          h(SfpPort, { label: 'S1' }),
          h(SfpPort, { label: 'S2' }),
        ),
      },
      {
        name: 'PatchPanel 19in 1U (24p)',
        expectedViewBox: '0 0 1120 96',
        element: h(PatchPanel, {
          slots: 24,
          ports: [
            { slot: 1, peer: 'fw-01' },
            { slot: 2, peer: 'fw-02' },
          ],
        }),
      },
      {
        name: 'PatchPanel 19in 2U (48p)',
        expectedViewBox: '0 0 1120 192',
        element: h(PatchPanel, { slots: 48, unloaded: false }),
      },
      {
        name: 'PatchPanel 10in 1U (12p)',
        expectedViewBox: '0 0 608 96',
        element: h(PatchPanel, {
          slots: 12,
          ports: [
            { slot: 1, peer: 'ont' },
            { slot: 2, peer: 'router' },
          ],
        }),
      },
      {
        name: 'ChassisFrame 19in 2U',
        expectedViewBox: '0 0 1120 192',
        element: h(
          ChassisFrame,
          { formFactor: 'rack-19in', u: 2 },
          h(StatusLedCluster, { modelLabel: 'NAS-2U' }),
          h(LcmScreenBay, { mode: 'system' }),
          h(DriveBay, { media: 'hdd-3.5', bays: 8, rows: 2 }),
          h(VentGrilleBay, { width: 120, align: 'right' }),
          h(PsuModuleBay, { index: 1, align: 'right' }),
        ),
      },
      {
        name: 'TwinHalfRackShelf 19in 1U',
        expectedViewBox: '0 0 1120 96',
        element: h(TwinHalfRackShelf, {
          left: h(
            PortBank,
            { rows: 1, density: '1u-compact' },
            h(Rj45Port, { label: '1' }),
            h(Rj45Port, { label: '2' }),
          ),
          right: h(
            PortBank,
            { rows: 1, density: '1u-compact' },
            h(SfpPort, { label: 'S1' }),
            h(SfpPort, { label: 'S2' }),
          ),
        }),
      },
      {
        name: 'SwitchUnit 48x-rj45-4x-sfp28 1U TOR',
        expectedViewBox: '0 0 1120 96',
        element: h(SwitchUnit, {
          preset: '48x-rj45-4x-sfp28',
          ports: [
            { port: 1, peer: 'fw-01' },
            { port: 49, peer: 'spine-01' },
          ],
        }),
      },
      {
        name: 'SwitchUnit 10in-8x-rj45-2x-sfp+',
        expectedViewBox: '0 0 608 96',
        element: h(SwitchUnit, { preset: '10in-8x-rj45-2x-sfp+' }),
      },
      {
        name: 'FirewallUnit enterprise-1u-ha',
        expectedViewBox: '0 0 1120 96',
        element: h(FirewallUnit, { preset: 'enterprise-1u-ha', defaultConnected: true }),
      },
      {
        name: 'RouterUnit core-2u-carrier',
        expectedViewBox: '0 0 1120 192',
        element: h(RouterUnit, { preset: 'core-2u-carrier', defaultConnected: true }),
      },
      {
        name: 'ServerUnit gpu-node-4u',
        expectedViewBox: '0 0 1120 384',
        element: h(ServerUnit, { preset: 'gpu-node-4u' }),
      },
      {
        name: 'NasUnit rack-2u-12lff',
        expectedViewBox: '0 0 1120 192',
        element: h(NasUnit, { preset: 'rack-2u-12lff' }),
      },
      {
        name: 'PduUnit 1u-switched-12x-c13',
        expectedViewBox: '0 0 1120 96',
        element: h(PduUnit, { preset: '1u-switched-12x-c13' }),
      },
      {
        name: 'UpsUnit 2u-smart-1500va (rear outlets)',
        expectedViewBox: '0 0 1120 192',
        element: h(UpsUnit, { preset: '2u-smart-1500va', face: 'back' }),
      },
      {
        name: 'BreakoutHarness 100g-to-4x25g-dac',
        element: h(BreakoutHarness, {
          preset: '100g-to-4x25g-dac',
          lanes: [{ lane: 1, peer: 'leaf-01' }],
        }),
      },
      {
        name: 'LagBundle 4x25G OM4 LACP',
        element: h(LagBundle, {
          lagId: 'Po1',
          media: 'mmf-om4',
          memberSpeedGbps: 25,
        }),
      },
      {
        name: 'RackElevation 12U full multi-device cabinet (single unified SVG)',
        element: h(
          RackElevation,
          {
            name: 'RK-TEST',
            units: 12,
            cables: [
              {
                fromU: 12,
                fromPort: 1,
                fromLabel: 'PP:01',
                toU: 11,
                toPort: 1,
                toLabel: 'SW:01',
                kind: 'copper',
              },
            ],
          },
          h(
            RackSlot,
            { u: 12, mountFace: 'front' },
            h(PatchPanel, { slots: 24, unloaded: false }),
          ),
          h(RackSlot, { u: 11 }, h(SwitchUnit, { preset: '24x-rj45-4x-sfp+' })),
          h(RackSlot, { u: 10, mountFace: 'front' }, h(BlankPanel, { variant: 'brush' })),
          h(RackSlot, { u: 10, mountFace: 'back' }, h(PduUnit, { preset: '1u-switched-12x-c13' })),
          h(RackSlot, { u: 9, slot: 'left' }, h(FirewallUnit, { preset: 'half-rack-6p' })),
          h(RackSlot, { u: 9, slot: 'right' }, h(ServerUnit, { preset: 'half-rack-minipc' })),
          h(RackSlot, { u: 4, height: 2 }, h(NasUnit, { preset: 'rack-2u-12lff' })),
          h(RackSlot, { u: 1, height: 2 }, h(UpsUnit, { preset: '2u-smart-1500va' })),
        ),
      },
    ];

    for (const spec of specimens) {
      const html = renderToStaticMarkup(spec.element);
      const svg = extractHardwareSvg(html);
      expect(svg.length, `${spec.name} should render a unified hardware <svg>`).toBeGreaterThan(0);
      expect(
        svg.match(/<svg\b/g)?.length,
        `${spec.name} must not nest <svg> inside hardware <svg>`,
      ).toBe(1);

      if (spec.expectedViewBox) {
        expect(svg, `${spec.name} viewBox`).toContain(
          `viewBox="${spec.expectedViewBox}"`,
        );
      }

      // Zero inner HTML <button> or <div> inside <svg>
      expect(svg, `${spec.name} inner <button>`).not.toContain('<button');
      expect(svg, `${spec.name} inner <div>`).not.toContain('<div');

      // Zero raw React :r1: colons inside url(#...) SVG references
      expect(svg, `${spec.name} colon in url(#...)`).not.toMatch(/url\(#[^)]*:/);

      // Roving tabIndex + accessible aria-label on interactive SVG <g role="button"> slots
      expect(svg, `${spec.name} interactive <g role="button">`).toContain('role="button"');
      expect(svg, `${spec.name} aria-label`).toContain('aria-label="');
      expect(svg, `${spec.name} primary roving tabIndex=0`).toContain('tabindex="0"');
      expect(svg, `${spec.name} sibling roving tabIndex=-1`).toContain('tabindex="-1"');
    }
  });

  test('DeviceNode, AccessPoint, and OntModem obey hugging chip, unified CAD blueprint, and static wiring rules', () => {
    const h = React.createElement;

    // 1. DeviceNode resting chip hugs content (w-fit, zero dead min-w-56 whitespace, zero /2P pill text)
    const restingHtml = renderToStaticMarkup(
      h(DeviceNode, {
        name: 'fw-edge-01',
        ip: '10.10.10.1',
        role: 'firewall',
        ports: [
          { port: 'WAN', media: 'pon', peer: 'ont-01' },
          { port: 'S1', media: 'sfp+', peer: 'core-sw' },
        ],
      }),
    );
    expect(restingHtml).toContain('w-fit');
    expect(restingHtml).not.toMatch(/\bmin-w-(?:48|52|56|60|64)\b/);
    expect(restingHtml).not.toContain('/2P');

    // 2. DeviceNode expanded renders anodized panel finish + top bevel highlight + per-port peer labels, and forwards surfaceColor
    const expandedHtml = renderToStaticMarkup(
      h(DeviceNode, {
        name: 'core-sw',
        ip: '10.20.10.2',
        defaultExpanded: true,
        surfaceColor: '#182232',
        ports: [
          { port: 1, peer: 'pfsense', peerPort: 'ix0', vlan: 10, speed: '2.5G' },
          { port: 'S1', media: 'sfp+', peer: 'truenas', vlan: 20, speed: '10G' },
        ],
      }),
    );
    expect(expandedHtml).toContain('pfsense');
    expect(expandedHtml).toContain('truenas');
    expect(expandedHtml).toContain('VLAN 10');
    expect(expandedHtml).toContain('linear-gradient(180deg,');
    expect(expandedHtml).toContain('inset 0 1px 0 0');
    expect(expandedHtml).toContain('--hw-surface:#182232');

    // Logical addressing badges stay flat shadcn (zero anodized gradients)
    const vlanHtml = renderToStaticMarkup(
      h(VlanBadge, { id: 10, name: 'MGMT', color: '#58a9e9' }),
    );
    const subnetHtml = renderToStaticMarkup(
      h(SubnetBar, {
        supernet: '10.20.0.0/22',
        subnets: [{ name: 'Core', cidr: '10.20.0.0/24', color: '#58a9e9' }],
      }),
    );
    expect(vlanHtml).not.toContain('linear-gradient');
    expect(subnetHtml).not.toContain('linear-gradient');

    // 3. AccessPoint variants render borderless CAD hardware SVGs (no outer HTML card box, supports surfaceColor)
    for (const variant of ['ceiling-disc', 'outdoor-sector', 'wall-plate'] as const) {
      const apHtml = renderToStaticMarkup(
        h(AccessPoint, {
          name: 'ap-living',
          variant,
          uplinkPeer: 'poe-sw:03',
          surfaceColor: '#182232',
        }),
      );
      const apSvg = extractHardwareSvg(apHtml);
      expect(apSvg.length).toBeGreaterThan(0);
      expect(apSvg.match(/<svg\b/g)?.length).toBe(1);
      expect(apSvg).not.toContain('<button');
      expect(apSvg).not.toContain('<div');
      expect(apSvg).not.toMatch(/url\(#[^)]*:/);
      expect(apHtml).toContain('whitespace-nowrap');
      expect(apHtml).toContain('--hw-surface:#182232');
      // Root div must NOT trap the SVG inside an outer border bg-card box
      const rootTag = /^<div[^>]*>/.exec(apHtml)?.[0] ?? '';
      expect(rootTag).not.toContain('bg-card');
      expect(rootTag).not.toContain('border-border');
    }

    // 4. OntModem renders desktop CAD chassis without fake dBm optical telemetry
    const ontHtml = renderToStaticMarkup(
      h(OntModem, { name: 'ont-01', preset: 'xgs-pon-10g', handoffPeer: 'fw-01:WAN' }),
    );
    expect(ontHtml).toContain('data-form-factor="desktop"');
    expect(ontHtml).not.toMatch(/dBm/i);

    // 5. ShowcaseGrid & UiStorefront block wrapper divs obey b4iTlAlqi (rounded-2xl + official @/components/ui/* primitives)
    const showcaseSrc = readFileSync(
      fileURLToPath(new URL('../../../docs/components/ui-showcase.tsx', import.meta.url)),
      'utf8',
    );
    expect(showcaseSrc).toContain("from '@/components/ui/button'");
    expect(showcaseSrc).toContain("from '@/components/ui/tabs'");
    expect(showcaseSrc).toContain("from '@/components/ui/input'");
    expect(showcaseSrc).not.toMatch(/className="not-prose(?![^"]*rounded-(?:2xl|3xl))[^"]*"/);
    expect(
      showcaseSrc.match(/not-prose[^"]*overflow-hidden rounded-3xl border border-border bg-card/g)?.length,
    ).toBe(2);

    const tabsSrc = readFileSync(
      fileURLToPath(new URL('../../../docs/components/ui/tabs.tsx', import.meta.url)),
      'utf8',
    );
    expect(tabsSrc).toContain('rounded-xl p-[3px]');
    expect(tabsSrc).toContain('h-full');
    expect(tabsSrc).toContain('rounded-lg border border-transparent');

    // 6. Multi-bay ChassisFrame units unwrap <React.Fragment> so sibling bays never collide at the same X offset
    const multiBayUnits: Array<[string, React.ReactElement]> = [
      ['FirewallUnit front', h(FirewallUnit, { preset: 'enterprise-1u-ha', ports: [{ port: '1', peer: 'core-sw' }] })],
      ['FirewallUnit back', h(FirewallUnit, { preset: 'enterprise-1u-ha', face: 'back' })],
      ['RouterUnit front', h(RouterUnit, { preset: 'edge-1u-12x-sfp28-2x-qsfp28' })],
      ['ServerUnit front', h(ServerUnit, { preset: 'gpu-node-4u' })],
      ['ServerUnit back', h(ServerUnit, { preset: 'compute-1u-10sff', face: 'back' })],
      ['NasUnit front', h(NasUnit, { preset: 'all-flash-1u-16e1s' })],
      ['PduUnit front', h(PduUnit, { preset: '1u-switched-12x-c13' })],
      ['UpsUnit front', h(UpsUnit, { preset: '2u-smart-1500va' })],
      ['UpsUnit back', h(UpsUnit, { preset: '2u-smart-1500va', face: 'back' })],
      ['OntModem front', h(OntModem, { preset: 'xgs-pon-10g' })],
    ];

    for (const [label, el] of multiBayUnits) {
      const html = renderToStaticMarkup(el);
      const bayTagMatches = [
        ...html.matchAll(
          /<g transform="translate\(([0-9.]+), [0-9.]+\)"[^>]*\b(?:data-port-bank|data-drive-bay|data-led-cluster|data-lcm-bay|data-vent-grille|data-psu-bay|data-pcie-bay)=/g,
        ),
      ].map((m) => Number(m[1]));
      expect(
        bayTagMatches.length,
        `${label} should mount >= 2 positioned interior bays`,
      ).toBeGreaterThanOrEqual(2);
      expect(
        new Set(bayTagMatches).size,
        `${label} has overlapping interior bays at identical X coordinates: ${bayTagMatches.join(', ')}`,
      ).toBe(bayTagMatches.length);
    }

    // Verify FirewallUnit port "1" assignment does not bleed onto CON port
    const fwAssignedHtml = renderToStaticMarkup(
      h(FirewallUnit, {
        preset: 'enterprise-1u-ha',
        ports: [{ port: '1', zone: 'TRUST', peer: 'core-sw' }],
      }),
    );
    expect(fwAssignedHtml).not.toContain('Console →');

    // Verify flattenElementChildren assigns unique React keys across sibling + nested Fragments
    const flattened = flattenElementChildren([
      h(Rj45Port, { label: '1' }),
      h(React.Fragment, null, h(Rj45Port, { label: '2' }), h(SfpPort, { label: 'S1' })),
    ]);
    const keys = flattened.map((el) => el.key);
    expect(new Set(keys).size).toBe(3);
  });
});
