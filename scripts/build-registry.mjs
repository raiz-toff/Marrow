#!/usr/bin/env node
// Builds the shadcn-compatible registry from packages/ui/src — the single
// source of the Marrow UI components. Every item owns ONLY its own file and
// declares sibling primitives via `registryDependencies` URLs so multi-item
// installs (`npx shadcn@latest add @marrow/rj45-port @marrow/switch-unit` and
// `npx marrow add switch-unit`) never duplicate or prompt to overwrite files.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const REGISTRY_HOMEPAGE = 'https://marrowdiagram.vercel.app';

/** npm packages a copied component may import (react is a peer of every host). */
const PEER_PACKAGES = new Set(['react', 'react-dom']);

/** npm packages lib/utils.ts (topology-types.ts) may import. */
const UTILS_PACKAGES = ['clsx', 'tailwind-merge'];

const UTILS_SPECIFIER = '../lib/utils.js';
const TYPES_SPECIFIER = './topology-types';

const registryUrl = (slug) => `${REGISTRY_HOMEPAGE}/r/${slug}.json`;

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

// Registry items for Marrow UI (`packages/ui/src/components/<name>.tsx`).
const REGISTRY_ITEMS = [
  {
    name: 'hardware-defs',
    type: 'registry:ui',
    title: 'Hardware CAD Substrate',
    description:
      'Audited 96u×U EIA-310 CAD coordinate constants, sanitized SVG defs, perforated vent patterns, PortAnchorMap types, and NetBox devicetype-library slug adapter.',
    dependencies: [],
  },
  {
    name: 'port-cassette',
    type: 'registry:ui',
    title: 'Port Cassette & Port Bank',
    description:
      'Dual-mode precision SVG port cassette substrate and multi-row PortBank matrix with odd/even numbering and roving-tabIndex keyboard navigation.',
    dependencies: [],
  },
  {
    name: 'topology-canvas',
    type: 'registry:ui',
    title: 'Marrow Diagram Embed',
    description:
      'Host frame for interactive HTML diagrams compiled by Marrow with live theme sync and fullscreen.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'rj45-port',
    type: 'registry:ui',
    title: 'RJ45 Port',
    description:
      'Flush-ganging 8P8C copper Ethernet keystone and switch MagJack cassette with PoE LEDs and row-2 latch flip.',
    dependencies: [],
  },
  {
    name: 'sfp-port',
    type: 'registry:ui',
    title: 'SFP+ Port',
    description:
      'Flush-ganging 1G/10G/25G SFP/SFP+/SFP28 optical and DAC transceiver cage cassette with duplex LC zirconia ferrules.',
    dependencies: [],
  },
  {
    name: 'qsfp-port',
    type: 'registry:ui',
    title: 'QSFP28 Port',
    description:
      'Flush-ganging 40G/100G/400G finned QSFP+/QSFP28 spine optical cage cassette with 4-lane MPO waveguides.',
    dependencies: [],
  },
  {
    name: 'pon-port',
    type: 'registry:ui',
    title: 'PON Fiber Port',
    description:
      'Flush-ganging keyed SC/APC FTTH XGS-PON and GPON simplex optical bulkhead cassette.',
    dependencies: [],
  },
  {
    name: 'console-port',
    type: 'registry:ui',
    title: 'Console Port',
    description:
      'Flush-ganging Glacier-collared out-of-band RJ45 rollover serial console cassette.',
    dependencies: [],
  },
  {
    name: 'usb-c-port',
    type: 'registry:ui',
    title: 'USB-C Console Port',
    description:
      'Flush-ganging Type-C out-of-band serial console and KVM port cassette.',
    dependencies: [],
  },
  {
    name: 'serial-port',
    type: 'registry:ui',
    title: 'RS-232 DB9 Port',
    description:
      'Flush-ganging D-subminiature DB9 9-pin serial port cassette with hexagonal jackscrew standoffs.',
    dependencies: [],
  },
  {
    name: 'power-port',
    type: 'registry:ui',
    title: 'IEC Power Port',
    description:
      'Flush-ganging IEC 60320 C13/C14 3-blade PSU inlet and UPS outlet port cassette.',
    dependencies: [],
  },
  {
    name: 'wireless-port',
    type: 'registry:ui',
    title: 'RF Coax Port',
    description:
      'Flush-ganging RP-SMA threaded coaxial Wi-Fi and 5G WWAN radio port cassette.',
    dependencies: [],
  },
  {
    name: 'virtual-port',
    type: 'registry:ui',
    title: 'Virtual Port',
    description:
      'Flush-ganging dashed logical tunnel, bridge, and loopback bus terminal cassette.',
    dependencies: [],
  },
  {
    name: 'chassis-frame',
    type: 'registry:ui',
    title: 'Universal Chassis Frame',
    description:
      'Universal SVG hardware enclosure supporting 19-inch (full & half-rack), 10-inch mini-rack, desktop, DIN-rail (TS35), and modular-slot form factors with auto-flow interior SVG bays.',
    dependencies: [],
  },
  {
    name: 'drive-bay',
    type: 'registry:ui',
    title: 'Hot-Swap Drive Bay',
    description:
      'Dual-mode 3.5-inch LFF, 2.5-inch SFF, and EDSFF E1.S NVMe hot-swap carrier sled matrix with cam latches and activity/fault light-pipes.',
    dependencies: [],
  },
  {
    name: 'patch-panel',
    type: 'registry:ui',
    title: 'Keystone Patch Panel',
    description:
      'EIA-310 19-inch and 10-inch linear-pitch sheet-metal SVG keystone patch panel with asymmetric rack ears, 6-port bezels, blank dust covers, and modular port inserts.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'switch-unit',
    type: 'registry:ui',
    title: 'Universal Network Switch',
    description:
      'Layer 3 composable network switch supporting 8 industry presets (24p/48p TOR, PoE+ LCM, 16x SFP+, 32x QSFP28 spine, 10-inch, desktop, DIN-rail), front/back faces, and NetBox device-type definitions.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'firewall-unit',
    type: 'registry:ui',
    title: 'Security Firewall Appliance',
    description:
      'Enterprise 1U HA NGFW, half-rack Protectli/OPNsense gateway, 10-inch mini-rack gateway, and fanless desktop security appliance with security zone telemetry.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'router-unit',
    type: 'registry:ui',
    title: 'Core & Edge Router',
    description:
      '1U 25G/100G BGP peering edge router, XGS-PON border router, 2U MPLS carrier router, and 10-inch micro core router.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'server-unit',
    type: 'registry:ui',
    title: 'Compute & GPU Server',
    description:
      '1U 10-bay NVMe compute server, 2U 12-bay LFF hypervisor, 4U 8-GPU RDMA node, and half-rack mini-PC hypervisor with front drive bays and rear BMC/PCIe/PSU faces.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'nas-unit',
    type: 'registry:ui',
    title: 'Network Storage (NAS / NVMe-oF)',
    description:
      '2U 12-bay LFF ZFS NAS, 1U 4-bay NVR, 1U 16-bay EDSFF E1.S all-flash NVMe-oF array, and 10-inch 6-bay SFF storage unit.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'pdu-unit',
    type: 'registry:ui',
    title: 'Switched Rack PDU',
    description:
      '1U 19-inch (12/16-outlet) and 10-inch (6-outlet) switched and metered IEC 60320 C13 rack Power Distribution Unit with OLED load meter.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'ups-unit',
    type: 'registry:ui',
    title: 'Rack Smart-UPS Battery Backup',
    description:
      '2U 1500VA Smart-UPS, 1U 1000VA Lithium UPS, and 10-inch 1U LiFePO4 mini-rack battery backup with runtime LCM and rear IEC C13 outlets.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'rack-elevation',
    type: 'registry:ui',
    title: 'EIA-310 Rack Elevation Cabinet',
    description:
      'Unified single-SVG 19-inch and 10-inch EIA-310 rack cabinet elevation (4U–48U) with Front/Back plane switching, twin half-rack U shelves, blank/brush panels, and orthogonal finger-duct cable routing.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'cable-badge',
    type: 'registry:ui',
    title: 'Physical Cable Badge',
    description:
      'Inline L1 patch cord specification badge for Cat6A, OS2/OM4/OM5 fiber, DAC/AOC twinax, SC/APC PON, and PoE++ media.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'patch-cord',
    type: 'registry:ui',
    title: 'Terminated Patch Cord',
    description:
      'Precision inline-SVG physical patch cable assembly supporting Cat6/Cat6A/Cat8 RJ45, OM4/OS2 LC, SC/APC PON, MPO-12/24, SFP28/QSFP28 DAC & AOC, console, DB9 serial, IEC power, RF coax, and PortAnchor catenary routing.',
    dependencies: [],
  },
  {
    name: 'network-link',
    type: 'registry:ui',
    title: 'Network Diagram Link & Legend',
    description:
      'Semantic ADR-0009 network diagram link renderer and 2-column CableLegend supporting access, double-rail 802.1Q trunk, routed, encrypted tunnel, BGP/OSPF peering, stack, wireless, console, power, and virtual links.',
    dependencies: [],
  },
  {
    name: 'breakout-harness',
    type: 'registry:ui',
    title: 'Optical & DAC Breakout Harness',
    description:
      'Interactive 1-to-N high-speed breakout schematic (100G QSFP28 to 4x25G SFP28, 400G QSFP-DD to 4x100G, MPO-12 to 6xLC Duplex).',
    dependencies: [],
  },
  {
    name: 'lag-bundle',
    type: 'registry:ui',
    title: '802.3ad LACP Link Bundle',
    description:
      'Multi-strand 802.3ad LACP, MLAG, and Linux bond link aggregation schematic with midpoint aggregation collar ring and per-member health.',
    dependencies: [],
  },
  {
    name: 'pinout-strip',
    type: 'registry:ui',
    title: 'RJ45 8P8C Pinout Strip',
    description:
      'Interactive 8P8C twisted-pair conductor termination diagram for T568B, T568A, crossover, and Cisco rollover serial console.',
    dependencies: [],
  },
  {
    name: 'device-node',
    type: 'registry:ui',
    title: 'Expandable Topology Device Node',
    description:
      'Compact hugging topology device chip with role icon well, inset status LED, and progressive-disclosure inline hardware port strip.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'access-point',
    type: 'registry:ui',
    title: 'Wireless Access Point',
    description:
      'Precision CAD Wi-Fi 7 ceiling disc, outdoor IP67 sector, and in-wall hospitality access point hardware blueprint with PoE+/PoE++ RJ45 uplink.',
    dependencies: [],
  },
  {
    name: 'ont-modem',
    type: 'registry:ui',
    title: 'FTTH ONT & 5G Demarcation Modem',
    description:
      'ISP demarcation XGS-PON / GPON Optical Network Terminal and 5G cellular CPE enclosure with keyed green SC/APC fiber bore and WAN handoff.',
    dependencies: [],
  },
  {
    name: 'vlan-badge',
    type: 'registry:ui',
    title: 'VLAN Badge & 802.1Q Trunk Bar',
    description:
      'IEEE 802.1Q VLAN tag pill and 802.1ad QinQ trunk bar separating Native PVID from Allowed Tagged VLANs.',
    dependencies: [],
  },
  {
    name: 'interface-tag',
    type: 'registry:ui',
    title: 'Network Interface Tag',
    description:
      'Monospace tabular chip for physical, sub-interface, and dashed virtual tunnel endpoints with link-state dot and IP CIDR.',
    dependencies: ['@phosphor-icons/react'],
  },
  {
    name: 'subnet-bar',
    type: 'registry:ui',
    title: 'Proportional CIDR Subnet Bar',
    description:
      'Proportional IPv4/IPv6 CIDR block partition bar showing child subnet allocations, VLAN bindings, and unallocated space.',
    dependencies: [],
  },
];

const KNOWN_UI_SLUGS = new Set(REGISTRY_ITEMS.map((i) => i.name));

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
 * Assemble every registry item (each owning strictly its own source file and
 * linking sibling items via deduplicated `registryDependencies` URLs) from packages/ui/src.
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

  const topologyTypesItem = {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: 'topology-types',
    type: 'registry:lib',
    title: 'Marrow UI Shared Types & cn Helper',
    description: 'Shared Tailwind class merger and network status/link-mode types for Marrow UI components.',
    dependencies: [...UTILS_PACKAGES],
    registryDependencies: [],
    files: [
      {
        path: 'ui/topology-types.ts',
        type: 'registry:lib',
        target: 'components/marrow/topology-types.ts',
        content: typesContent,
      },
    ],
  };

  /** Read one component, validate and rewrite its imports into sibling registryDependencies. */
  const loadComponent = (name, allowedPackages) => {
    const sourcePath = join(srcDir, 'components', `${name}.tsx`);
    const siblingDeps = new Set();
    let usesTypes = false;
    const content = read(sourcePath).replace(IMPORT_RE, (match, from, dynamic) => {
      const spec = from ?? dynamic;
      if (spec === UTILS_SPECIFIER) {
        usesTypes = true;
        return match.replace(spec, TYPES_SPECIFIER);
      }
      const sibling = /^\.\/([a-z0-9-]+)\.js$/.exec(spec);
      if (sibling) {
        const depName = sibling[1];
        if (!KNOWN_UI_SLUGS.has(depName)) {
          throw new Error(
            `${sourcePath}: imports unregistered sibling "./${depName}.js" — add "${depName}" to REGISTRY_ITEMS in scripts/build-registry.mjs`,
          );
        }
        siblingDeps.add(depName);
        return match.replace(spec, `./${depName}`);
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
    return { content, siblingDeps: [...siblingDeps], usesTypes };
  };

  const uiItems = REGISTRY_ITEMS.map((item) => {
    const allowedPackages = new Set(item.dependencies ?? []);
    const loaded = loadComponent(item.name, allowedPackages);
    const registryDependencies = [];
    if (loaded.usesTypes) {
      registryDependencies.push(registryUrl('topology-types'));
    }
    for (const depSlug of loaded.siblingDeps) {
      registryDependencies.push(registryUrl(depSlug));
    }

    return {
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      ...item,
      dependencies: [...(item.dependencies ?? [])],
      registryDependencies,
      files: [
        {
          path: `ui/${item.name}.tsx`,
          type: 'registry:ui',
          target: `components/marrow/${item.name}.tsx`,
          content: loaded.content,
        },
      ],
    };
  });

  return [MARROW_THEME_ITEM, topologyTypesItem, ...uiItems];
}

/** Write registry.json and the docs/public/r endpoints. */
export function writeRegistry(rootDir = DEFAULT_ROOT) {
  const builtItems = buildRegistryItems(rootDir);
  const publicDir = join(rootDir, 'docs', 'public', 'r');
  rmSync(publicDir, { recursive: true, force: true });
  mkdirSync(publicDir, { recursive: true });

  const registryCatalog = {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'marrow',
    homepage: REGISTRY_HOMEPAGE,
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

  // 3. Individual docs/public/r/[name].json
  for (const item of builtItems) {
    const itemJson = JSON.stringify(item, null, 2);
    writeFileSync(join(publicDir, `${item.name}.json`), itemJson);
  }
  console.log(`✔ Generated ${builtItems.length} individual component registry endpoints in docs/public/r/`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  writeRegistry();
}
