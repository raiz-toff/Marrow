'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  CodeIcon,
  CopyIcon,
  MagnifyingGlassIcon,
  RowsIcon,
  SquaresFourIcon,
  TerminalWindowIcon,
  XIcon,
} from '@phosphor-icons/react';
import {
  AccessPoint,
  BreakoutHarness,
  CableBadge,
  ChassisFrame,
  ConsolePort,
  DeviceNode,
  DriveBay,
  FirewallUnit,
  InterfaceTag,
  LagBundle,
  LcmScreenBay,
  NasUnit,
  NetworkLink,
  OntModem,
  PatchCord,
  PatchPanel,
  PduUnit,
  PinoutStrip,
  PonPort,
  PortBank,
  PowerPort,
  PsuModuleBay,
  QsfpPort,
  RackElevation,
  RackSlot,
  Rj45Port,
  RouterUnit,
  SerialPort,
  ServerUnit,
  SfpPort,
  StatusLedCluster,
  SubnetBar,
  SwitchUnit,
  UpsUnit,
  UsbCPort,
  VentGrilleBay,
  VirtualPort,
  VlanTrunkBar,
  WirelessPort,
} from '@marrow/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { copyToClipboard } from '../lib/copy';

export interface ShowcaseItemProps {
  /** Specimen title or component name (e.g. `"RJ45"`, `"Switch"`). */
  title: string;
  /** Optional secondary mono spec (`"8P8C · PoE+"`, `"19-Inch · 1U"`). */
  meta?: string;
  /** Optional link to the component's dedicated page (used on category catalog grids). */
  href?: string;
  /** Registry slug for 1-click `npx shadcn@latest add @marrow/<name>` copy. */
  name?: string;
  /** Optional copyable JSX code snippet for this specimen cell. */
  code?: string;
  /** Span 2 or 3 columns in Grid view for wide multi-port assemblies. @default 1 */
  colSpan?: 1 | 2 | 3;
  children: React.ReactNode;
}

export interface ShowcaseGridProps {
  /** Default view mode (`"grid"` hairline bento or `"list"` hairline rows). @default "grid" */
  defaultView?: 'grid' | 'list';
  /** Desktop grid column count (`2` or `3`). @default 3 */
  columns?: 2 | 3;
  /** Optional registry slug shown as a 1-click CLI copy command in the header bar. */
  installName?: string;
  children: React.ReactNode;
}

export function ShowcaseItem({ children }: ShowcaseItemProps) {
  return <>{children}</>;
}

/**
 * Canonical `b4iTlAlqi` (`base-rhea`) Component Block Container.
 * Outer `rounded-2xl` `--card` shell frame with `1px` `--border` dividers,
 * official `@base-ui/react` `Button` & `Tabs` chrome, and `--background` specimen stages.
 */
export function ShowcaseGrid({
  defaultView = 'grid',
  columns = 3,
  installName,
  children,
}: ShowcaseGridProps) {
  const [view, setView] = useState<'grid' | 'list'>(defaultView);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openCodeIdx, setOpenCodeIdx] = useState<number | null>(null);

  const items = React.Children.toArray(children)
    .filter(React.isValidElement)
    .map((el) => (el as React.ReactElement<ShowcaseItemProps>).props);

  const copy = async (text: string, id: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    }
  };

  const headerCli = installName
    ? `npx shadcn@latest add @marrow/${installName}`
    : null;

  return (
    <div className="not-prose my-6 overflow-hidden rounded-3xl border border-border bg-card text-card-foreground">
      {/* Top base-rhea Chrome Bar (6px uniform top/bottom/right inset so 16px outer -> 10px TabsList -> 7px TabsTrigger align concentrically) */}
      <div className="flex items-center justify-between gap-3 border-b border-border bg-card py-1.5 pr-1.5 pl-3.5">
        <div className="flex items-center gap-2 min-w-0">
          {headerCli ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void copy(headerCli, 'header-cli')}
              className="max-w-full font-mono text-xs text-muted-foreground hover:text-foreground"
              title="Copy install command"
            >
              <TerminalWindowIcon data-icon="inline-start" className="size-3.5 shrink-0" />
              <span className="truncate">{headerCli}</span>
              {copiedId === 'header-cli' ? (
                <CheckIcon data-icon="inline-end" className="size-3.5 shrink-0 text-[#4cbc64]" />
              ) : (
                <CopyIcon data-icon="inline-end" className="size-3.5 shrink-0 opacity-70" />
              )}
            </Button>
          ) : (
            <span className="px-1 font-mono text-xs tabular-nums text-muted-foreground">
              {items.length} {items.length === 1 ? 'specimen' : 'components'}
            </span>
          )}
        </div>

        {/* Official base-rhea TabsList Grid ⇄ List Switcher */}
        <Tabs
          value={view}
          onValueChange={(v) => setView(v as 'grid' | 'list')}
          className="gap-0"
        >
          <TabsList className="h-7">
            <TabsTrigger
              value="list"
              aria-label="List view"
              title="List view"
              className="px-2 text-xs"
            >
              <RowsIcon className="size-3.5" />
            </TabsTrigger>
            <TabsTrigger
              value="grid"
              aria-label="Grid view"
              title="Grid view"
              className="px-2 text-xs"
            >
              <SquaresFourIcon className="size-3.5" />
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Mode A: 1px Hairline Bento Grid */}
      {view === 'grid' ? (
        <div
          className={`grid gap-px bg-border ${
            columns === 2
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {items.map((item, idx) => {
            const cli = item.name
              ? `npx shadcn@latest add @marrow/${item.name}`
              : null;
            const spanClass =
              item.colSpan === 3
                ? 'sm:col-span-2 lg:col-span-3'
                : item.colSpan === 2
                  ? columns === 2
                    ? 'md:col-span-2'
                    : 'sm:col-span-2'
                  : '';
            const showCode = openCodeIdx === idx && Boolean(item.code);

            return (
              <div
                key={idx}
                className={`group/cell relative flex min-h-[220px] flex-col justify-between bg-background p-5 text-foreground transition-colors ${spanClass}`}
              >
                {/* Top Row: Registry Slug + base-rhea Ghost/Outline Action Buttons */}
                <div className="flex items-center justify-between gap-2 min-h-6">
                  {item.name ? (
                    <span className="truncate whitespace-nowrap rounded-lg bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                      @marrow/{item.name}
                    </span>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-1 shrink-0">
                    {item.code && (
                      <Button
                        variant={showCode ? 'secondary' : 'ghost'}
                        size="icon-xs"
                        onClick={() =>
                          setOpenCodeIdx((prev) => (prev === idx ? null : idx))
                        }
                        aria-pressed={showCode}
                        title="Toggle code"
                        aria-label="Toggle code"
                      >
                        <CodeIcon />
                      </Button>
                    )}

                    {cli && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => void copy(cli, `cli-${idx}`)}
                        title={`Copy: ${cli}`}
                        aria-label={`Copy install command for ${item.title}`}
                      >
                        {copiedId === `cli-${idx}` ? (
                          <CheckIcon className="text-[#4cbc64]" />
                        ) : (
                          <CopyIcon />
                        )}
                      </Button>
                    )}

                    {item.href && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        nativeButton={false}
                        render={
                          <Link
                            href={item.href}
                            title={`Open ${item.title}`}
                            aria-label={`Open ${item.title}`}
                          />
                        }
                      >
                        <ArrowUpRightIcon />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Center Stage Specimen (or Inline Code Panel) */}
                {showCode ? (
                  <div className="my-3 w-full overflow-x-auto rounded-xl border border-border bg-card p-3.5 font-mono text-xs text-card-foreground">
                    <pre className="whitespace-pre leading-relaxed">
                      {item.code}
                    </pre>
                  </div>
                ) : (
                  <div className="my-4 flex flex-1 w-full items-center justify-center overflow-x-auto">
                    {item.children}
                  </div>
                )}

                {/* Bottom Caption */}
                <div className="flex items-baseline justify-between gap-3 pt-1">
                  {item.href ? (
                    <Link
                      href={item.href}
                      className="whitespace-nowrap text-xs font-semibold text-foreground hover:underline"
                    >
                      {item.title}
                    </Link>
                  ) : (
                    <span className="text-xs font-semibold text-foreground">
                      {item.title}
                    </span>
                  )}

                  {item.meta && (
                    <span className="truncate font-mono text-xs tabular-nums text-muted-foreground">
                      {item.meta}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Mode B: 1px Hairline List View */
        <div className="divide-y divide-border bg-background text-foreground">
          {items.map((item, idx) => {
            const cli = item.name
              ? `npx shadcn@latest add @marrow/${item.name}`
              : null;
            const showCode = openCodeIdx === idx && Boolean(item.code);

            return (
              <div key={idx} className="flex flex-col bg-background">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 px-5 py-5">
                  <div className="flex items-center overflow-x-auto min-w-0 py-1">
                    {item.children}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="flex flex-col sm:items-end">
                      {item.href ? (
                        <Link
                          href={item.href}
                          className="text-xs font-semibold text-foreground hover:underline"
                        >
                          {item.title}
                        </Link>
                      ) : (
                        <span className="text-xs font-semibold text-foreground">
                          {item.title}
                        </span>
                      )}
                      {item.meta && (
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                          {item.meta}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {item.code && (
                        <Button
                          variant={showCode ? 'secondary' : 'outline'}
                          size="xs"
                          onClick={() =>
                            setOpenCodeIdx((prev) => (prev === idx ? null : idx))
                          }
                          aria-pressed={showCode}
                        >
                          <CodeIcon data-icon="inline-start" />
                          <span>Code</span>
                        </Button>
                      )}

                      {cli && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => void copy(cli, `list-cli-${idx}`)}
                          className="font-mono"
                        >
                          {copiedId === `list-cli-${idx}` ? (
                            <CheckIcon data-icon="inline-start" className="text-[#4cbc64]" />
                          ) : (
                            <CopyIcon data-icon="inline-start" />
                          )}
                          <span>Add</span>
                        </Button>
                      )}

                      {item.href && (
                        <Button
                          variant="outline"
                          size="icon-xs"
                          nativeButton={false}
                          render={
                            <Link
                              href={item.href}
                              title={`Open ${item.title}`}
                              aria-label={`Open ${item.title}`}
                            />
                          }
                        >
                          <ArrowUpRightIcon />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {showCode && item.code && (
                  <div className="border-t border-border bg-card px-5 py-3.5 overflow-x-auto font-mono text-xs text-card-foreground">
                    <pre className="whitespace-pre leading-relaxed">
                      {item.code}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Unified Marrow UI Component Storefront
// ---------------------------------------------------------------------------

type StorefrontCategoryKey =
  | 'racks'
  | 'devices'
  | 'cabling'
  | 'ports'
  | 'modules'
  | 'addressing';

interface StorefrontAisleMeta {
  key: StorefrontCategoryKey;
  label: string;
  tagline: string;
  href: string;
  columns: 2 | 3 | 5;
}

interface StorefrontProductItem {
  slug: string;
  title: string;
  category: StorefrontCategoryKey;
  meta: string;
  href: string;
  colSpan?: 1 | 2;
  keywords: string;
  render: () => React.ReactNode;
}

const AISLES: readonly StorefrontAisleMeta[] = [
  {
    key: 'racks',
    label: 'Racks & Gear',
    tagline: 'EIA-310 19-inch & 10-inch cabinets, switches, panels, firewalls, servers, NAS, PDUs & UPS',
    href: '/docs/ui/racks',
    columns: 2,
  },
  {
    key: 'devices',
    label: 'Devices',
    tagline: 'Expandable topology nodes, Wi-Fi 7 CAD access points & FTTH/5G demarcation hardware',
    href: '/docs/ui/devices',
    columns: 2,
  },
  {
    key: 'cabling',
    label: 'Cabling',
    tagline: 'Terminated patch cords, ADR-0009 diagram links, optical breakouts, LACP bundles & T568B pinouts',
    href: '/docs/ui/cabling',
    columns: 2,
  },
  {
    key: 'ports',
    label: 'Ports',
    tagline: 'Atomic flush-ganging CAD keystone & transceiver connectors',
    href: '/docs/ui/ports',
    columns: 5,
  },
  {
    key: 'modules',
    label: 'Modules & Bays',
    tagline: 'Composable 5-form-factor chassis frames & hot-swap storage sled bays',
    href: '/docs/ui/modules',
    columns: 2,
  },
  {
    key: 'addressing',
    label: 'Addressing',
    tagline: 'IEEE 802.1Q / QinQ VLAN badges & trunk bars, interface chips & CIDR subnet maps',
    href: '/docs/ui/addressing',
    columns: 2,
  },
];

const STOREFRONT_ITEMS: readonly StorefrontProductItem[] = [
  // 1. RACKS & GEAR (9)
  {
    slug: 'rack-elevation',
    title: 'Rack Elevation',
    category: 'racks',
    meta: '19" & 10" · Front ⇄ Back · Raceway Routing',
    href: '/docs/ui/racks/rack-elevation',
    colSpan: 2,
    keywords: 'cabinet 42u 12u rack elevation front back patch cable raceway',
    render: () => (
      <div className="w-full max-w-3xl">
        <RackElevation
          name="RK-01 · 8U CORE"
          units={8}
          cables={[
            { fromU: 8, fromPort: 2, fromLabel: 'PP-01:02', toU: 7, toPort: 4, toLabel: 'SW-01:04', kind: 'copper', speed: '2.5G', vlan: 10 },
            { fromU: 7, fromPort: 23, fromLabel: 'SW-01:S1', toU: 6, toPort: 6, toLabel: 'FW-01:S1', kind: 'dac', speed: '10G', vlan: '10,20,30' },
            { fromU: 7, fromPort: 24, fromLabel: 'SW-01:S2', toU: 5, toPort: 6, toLabel: 'PVE-01:S1', kind: 'fiber', speed: '10G', vlan: 20 },
          ]}
        >
          <RackSlot u={8} mountFace="front">
            <PatchPanel
              name="PP-01"
              slots={24}
              ports={[
                { slot: 1, peer: 'ont-01', media: 'pon', color: '#4cbc64' },
                { slot: 2, peer: 'ap-living', poe: 'at', color: '#58a9e9' },
                { slot: 19, peer: 'core-uplink', media: 'sfp+', color: '#19A9B8' },
              ]}
            />
          </RackSlot>
          <RackSlot u={7}>
            <SwitchUnit preset="24x-rj45-4x-sfp+" defaultConnected />
          </RackSlot>
          <RackSlot u={6} slot="left">
            <FirewallUnit preset="half-rack-6p" model="FW-01" defaultConnected />
          </RackSlot>
          <RackSlot u={6} slot="right">
            <FirewallUnit preset="half-rack-6p" model="FW-02" haState="standby" defaultConnected />
          </RackSlot>
          <RackSlot u={5} slot="left">
            <ServerUnit preset="half-rack-minipc" hostname="pve-01" />
          </RackSlot>
          <RackSlot u={5} slot="right">
            <ServerUnit preset="half-rack-minipc" hostname="pve-02" />
          </RackSlot>
          <RackSlot u={3} height={2}>
            <NasUnit preset="rack-2u-12lff" />
          </RackSlot>
          <RackSlot u={1} height={2}>
            <UpsUnit preset="2u-smart-1500va" />
          </RackSlot>
        </RackElevation>
      </div>
    ),
  },
  {
    slug: 'switch-unit',
    title: 'Switch',
    category: 'racks',
    meta: '8 Presets · 19" / 10" / Desktop / DIN · NetBox',
    href: '/docs/ui/racks/switch-unit',
    colSpan: 2,
    keywords: 'switch tor 24p 48p poe sfp28 qsfp28 spine arista cisco unifi netbox',
    render: () => <SwitchUnit preset="48x-rj45-4x-sfp28" defaultConnected telemetry={false} />,
  },
  {
    slug: 'patch-panel',
    title: 'Patch Panel',
    category: 'racks',
    meta: '1U 24p · 2U 48p · 10" 12p · Mixed Keystones',
    href: '/docs/ui/racks/patch-panel',
    keywords: 'keystone patch panel 110 idc punchdown structured cabling',
    render: () => (
      <PatchPanel
        name="PP-01"
        spec="HYBRID"
        slots={24}
        telemetry={false}
        ports={[
          { slot: 1, peer: 'fw-01', color: '#58a9e9' },
          { slot: 2, peer: 'fw-02', color: '#58a9e9' },
          { slot: 3, peer: 'ap-01', poe: 'at', color: '#4cbc64' },
          { slot: 7, media: 'pon', peer: 'ont-01', color: '#4cbc64' },
          { slot: 19, media: 'sfp+', peer: 'core-sw', color: '#19A9B8' },
        ]}
      />
    ),
  },
  {
    slug: 'firewall-unit',
    title: 'Firewall',
    category: 'racks',
    meta: '1U HA NGFW · Half-Rack · 10" · Fanless Desktop',
    href: '/docs/ui/racks/firewall-unit',
    keywords: 'firewall ngfw opnsense pfsense protectli security ha gateway',
    render: () => <FirewallUnit preset="enterprise-1u-ha" defaultConnected telemetry={false} />,
  },
  {
    slug: 'router-unit',
    title: 'Router',
    category: 'racks',
    meta: '1U BGP Edge · XGS-PON Border · 2U Carrier',
    href: '/docs/ui/racks/router-unit',
    keywords: 'router bgp mpls edge core mikrotik juniper sfp28 qsfp28',
    render: () => <RouterUnit preset="edge-1u-12x-sfp28-2x-qsfp28" defaultConnected telemetry={false} />,
  },
  {
    slug: 'server-unit',
    title: 'Server',
    category: 'racks',
    meta: '1U 10-NVMe · 2U 12-LFF · 4U GPU · Half-Rack',
    href: '/docs/ui/racks/server-unit',
    keywords: 'server compute hypervisor proxmox gpu node minipc bmc',
    render: () => <ServerUnit preset="compute-1u-10sff" telemetry={false} />,
  },
  {
    slug: 'nas-unit',
    title: 'NAS Storage',
    category: 'racks',
    meta: '2U 12-LFF ZFS · 1U 16-E1.S NVMe · 10" 6-SFF',
    href: '/docs/ui/racks/nas-unit',
    keywords: 'nas storage zfs truenas nvme nvr raid lff sff e1s',
    render: () => <NasUnit preset="all-flash-1u-16e1s" telemetry={false} />,
  },
  {
    slug: 'pdu-unit',
    title: 'Rack PDU',
    category: 'racks',
    meta: '1U 12/16× IEC C13 · 10" 6× C13 · Feed A/B',
    href: '/docs/ui/racks/pdu-unit',
    keywords: 'pdu power distribution switched c13 l6-20p feed a feed b',
    render: () => <PduUnit preset="1u-switched-12x-c13" telemetry={false} />,
  },
  {
    slug: 'ups-unit',
    title: 'Smart-UPS',
    category: 'racks',
    meta: '2U 1500VA · 1U 1000VA Li-Ion · 10" LiFePO4',
    href: '/docs/ui/racks/ups-unit',
    colSpan: 2,
    keywords: 'ups battery backup 1500va lithium lifepo4 nut nmc',
    render: () => (
      <div className="w-full max-w-2xl">
        <UpsUnit preset="1u-lithium-1000va" telemetry={false} />
      </div>
    ),
  },

  // 2. DEVICES (3)
  {
    slug: 'device-node',
    title: 'Device Node',
    category: 'devices',
    meta: 'Hugging Chip · Inline Expandable Port Strip',
    href: '/docs/ui/devices/device-node',
    colSpan: 2,
    keywords: 'device node topology tile expandable ports switch firewall server',
    render: () => (
      <DeviceNode
        name="core-sw"
        model="SG3210XHP-M2 · 8× 2.5G PoE+"
        ip="10.20.10.2"
        role="switch"
        defaultExpanded
        ports={[
          { port: 1, peer: 'pfsense', peerPort: 'ix0', mode: 'trunk', vlans: ['#58a9e9', '#19A9B8', '#4cbc64'], speed: '2.5G' },
          { port: 2, peer: 'pfsense', peerPort: 'ix1', mode: 'trunk', vlans: ['#58a9e9', '#19A9B8', '#4cbc64'], speed: '2.5G' },
          { port: 3, peer: 'atlas', vlan: 10, color: '#58a9e9', speed: '2.5G' },
          { port: 4, peer: 'work-dock', vlan: 10, color: '#58a9e9', speed: '2.5G' },
          { port: 5, peer: 'pikvm', vlan: 10, color: '#f2af54', poe: 'af', speed: '1G' },
          { port: 'S1', media: 'sfp+', peer: 'truenas', vlan: 20, color: '#19A9B8', speed: '10G' },
        ]}
      />
    ),
  },
  {
    slug: 'access-point',
    title: 'Access Point',
    category: 'devices',
    meta: 'Ceiling Disc · Outdoor IP67 · Wall Plate',
    href: '/docs/ui/devices/access-point',
    keywords: 'wifi wireless access point ap ceiling outdoor wall plate poe',
    render: () => (
      <AccessPoint
        name="ap-living"
        radioSpec="Wi-Fi 7 · BE11000"
        uplinkPeer="poe-sw:03"
        uplinkSpeed="10G"
        poe="bt"
      />
    ),
  },
  {
    slug: 'ont-modem',
    title: 'ONT / 5G Modem',
    category: 'devices',
    meta: 'XGS-PON SC/APC · GPON Bridge · 5G CPE',
    href: '/docs/ui/devices/ont-modem',
    keywords: 'ont modem ftth xgs-pon gpon fiber 5g cellular demarc isp',
    render: () => (
      <OntModem
        name="ont-01"
        preset="xgs-pon-10g"
        carrier="XGS-PON · 10G"
        handoffPeer="fw-01:WAN"
      />
    ),
  },

  // 3. CABLING (6)
  {
    slug: 'patch-cord',
    title: 'Patch Cord',
    category: 'cabling',
    meta: 'Cat6A · OM4/OS2 LC · SC/APC · DAC · IEC Power',
    href: '/docs/ui/cabling/patch-cord',
    keywords: 'patch cord cable rj45 lc fiber sc apc mpo dac twinax power',
    render: () => <PatchCord media="mmf-om4" speed="25G" label="2m" polarity="A-B" />,
  },
  {
    slug: 'network-link',
    title: 'Diagram Link',
    category: 'cabling',
    meta: 'Access · Double-Rail Trunk · Tunnel · Peering',
    href: '/docs/ui/cabling/network-link',
    keywords: 'network link diagram edge trunk tunnel wireguard bgp legend',
    render: () => (
      <NetworkLink
        kind="fiber"
        mode="trunk"
        speed="10G"
        vlans="10,20,30"
        fromPort="S1"
        toPort="ix0"
      />
    ),
  },
  {
    slug: 'breakout-harness',
    title: 'Breakout Harness',
    category: 'cabling',
    meta: '100G → 4×25G · 400G → 4×100G · MPO-12 → 6×LC',
    href: '/docs/ui/cabling/breakout-harness',
    keywords: 'breakout fanout qsfp28 sfp28 mpo lc splitter harness',
    render: () => <BreakoutHarness preset="qsfp28-to-4x-sfp28" />,
  },
  {
    slug: 'lag-bundle',
    title: 'LAG Bundle',
    category: 'cabling',
    meta: '802.3ad LACP · MLAG · Capacity Derating',
    href: '/docs/ui/cabling/lag-bundle',
    keywords: 'lag lacp port-channel bond mlag bundle aggregation',
    render: () => <LagBundle name="po1" aggregateSpeed="50G" />,
  },
  {
    slug: 'cable-badge',
    title: 'Cable Badge',
    category: 'cabling',
    meta: '17 Media Standards · TIA-598-C Swatches',
    href: '/docs/ui/cabling/cable-badge',
    keywords: 'cable badge media cat6a os2 om4 dac poe swatch',
    render: () => (
      <div className="flex flex-wrap items-center justify-center gap-2">
        <CableBadge media="cat6a" speed="10G" poe="bt" />
        <CableBadge media="smf-os2" speed="25G" length="10km" />
        <CableBadge media="pon-apc" speed="10G" />
      </div>
    ),
  },
  {
    slug: 'pinout-strip',
    title: 'Pinout Strip',
    category: 'cabling',
    meta: 'T568B · T568A · Crossover · Cisco Rollover',
    href: '/docs/ui/cabling/pinout-strip',
    keywords: 'pinout t568b t568a rj45 8p8c crossover rollover twisted pair',
    render: () => <PinoutStrip standard="T568B" />,
  },

  // 4. PORTS (10)
  {
    slug: 'rj45-port',
    title: 'RJ45',
    category: 'ports',
    meta: '8P8C · PoE++',
    href: '/docs/ui/ports/rj45-port',
    keywords: 'rj45 ethernet copper 8p8c poe keystone port',
    render: () => <Rj45Port label="01" poe="bt" color="#58a9e9" size="lg" />,
  },
  {
    slug: 'sfp-port',
    title: 'SFP+',
    category: 'ports',
    meta: '10G/25G LC',
    href: '/docs/ui/ports/sfp-port',
    keywords: 'sfp sfp+ sfp28 optical lc duplex fiber dac port',
    render: () => <SfpPort label="S1" color="#19A9B8" size="lg" />,
  },
  {
    slug: 'qsfp-port',
    title: 'QSFP28',
    category: 'ports',
    meta: '100G/400G MPO',
    href: '/docs/ui/ports/qsfp-port',
    keywords: 'qsfp qsfp28 qsfp-dd 100g 400g spine mpo port',
    render: () => <QsfpPort label="Q1" color="#19A9B8" size="lg" />,
  },
  {
    slug: 'pon-port',
    title: 'PON Fiber',
    category: 'ports',
    meta: 'SC/APC 8°',
    href: '/docs/ui/ports/pon-port',
    keywords: 'pon xgs-pon gpon sc apc green fiber ftth port',
    render: () => <PonPort label="PON" color="#4cbc64" size="lg" />,
  },
  {
    slug: 'console-port',
    title: 'Console',
    category: 'ports',
    meta: 'RJ45 OOB',
    href: '/docs/ui/ports/console-port',
    keywords: 'console rollover serial oob management port',
    render: () => <ConsolePort label="CON" size="lg" />,
  },
  {
    slug: 'usb-c-port',
    title: 'USB-C',
    category: 'ports',
    meta: 'Type-C OOB',
    href: '/docs/ui/ports/usb-c-port',
    keywords: 'usb-c type-c console kvm oob port',
    render: () => <UsbCPort label="USB" color="#19A9B8" size="lg" />,
  },
  {
    slug: 'serial-port',
    title: 'Serial DB9',
    category: 'ports',
    meta: 'RS-232 9-Pin',
    href: '/docs/ui/ports/serial-port',
    keywords: 'serial rs232 db9 d-sub industrial ups port',
    render: () => <SerialPort label="COM1" size="lg" />,
  },
  {
    slug: 'power-port',
    title: 'IEC Power',
    category: 'ports',
    meta: 'C13 / C14 AC',
    href: '/docs/ui/ports/power-port',
    keywords: 'iec 60320 c13 c14 ac power psu pdu ups port',
    render: () => <PowerPort label="PSU1" color="#f2af54" size="lg" />,
  },
  {
    slug: 'wireless-port',
    title: 'RF Coax',
    category: 'ports',
    meta: 'RP-SMA 50Ω',
    href: '/docs/ui/ports/wireless-port',
    keywords: 'rp-sma sma coax rf antenna wifi 5g mimo port',
    render: () => <WirelessPort label="ANT1" color="#4cbc64" size="lg" />,
  },
  {
    slug: 'virtual-port',
    title: 'Virtual',
    category: 'ports',
    meta: 'Logical / WG',
    href: '/docs/ui/ports/virtual-port',
    keywords: 'virtual loopback bridge wireguard vxlan tunnel port',
    render: () => <VirtualPort label="WG0" size="lg" />,
  },

  // 5. MODULES & BAYS (2)
  {
    slug: 'chassis-frame',
    title: 'Chassis Frame',
    category: 'modules',
    meta: '19" · 10" · Desktop · DIN-Rail · Modular-Slot',
    href: '/docs/ui/modules/chassis-frame',
    keywords: 'chassis frame enclosure 19-inch 10-inch din-rail desktop lcm psu vent',
    render: () => (
      <ChassisFrame formFactor="rack-19in" u={1} modelLabel="APP-1U">
        <StatusLedCluster vendorLabel="MARROW" modelLabel="APP-1U" />
        <LcmScreenBay mode="ha" primaryMetric="ACTIVE" secondaryMetric="HA · VRRP" />
        <PortBank rows={2} density="1u-compact">
          <Rj45Port label="1" color="#58a9e9" />
          <Rj45Port label="2" color="#58a9e9" />
          <Rj45Port label="3" color="#4cbc64" poe="at" />
          <Rj45Port label="4" color="#4cbc64" poe="at" />
          <Rj45Port label="5" connected={false} />
          <Rj45Port label="6" connected={false} />
        </PortBank>
        <VentGrilleBay width={180} fans={2} align="right" />
        <PsuModuleBay index={1} watts="550W" align="right" />
      </ChassisFrame>
    ),
  },
  {
    slug: 'drive-bay',
    title: 'Drive Bay',
    category: 'modules',
    meta: '3.5" LFF · 2.5" SFF · EDSFF E1.S NVMe',
    href: '/docs/ui/modules/drive-bay',
    keywords: 'drive bay storage sled hdd ssd nvme e1s zfs raid',
    render: () => (
      <DriveBay
        media="nvme-e1s"
        bays={12}
        defaultCapacity="7.68T"
        telemetry={false}
        drives={[
          { bay: 1, state: 'active' },
          { bay: 2, state: 'active' },
          { bay: 11, state: 'spare' },
          { bay: 12, state: 'empty' },
        ]}
      />
    ),
  },

  // 6. ADDRESSING (3)
  {
    slug: 'subnet-bar',
    title: 'Subnet Bar',
    category: 'addressing',
    meta: 'Proportional CIDR Supernet Partitioning',
    href: '/docs/ui/addressing/subnet-bar',
    colSpan: 2,
    keywords: 'cidr subnet supernet ipv4 ipv6 partition address block',
    render: () => (
      <div className="w-full max-w-2xl">
        <SubnetBar
          supernet="10.10.0.0/21"
          title="HQ Core Supernet"
          subnets={[
            { cidr: '10.10.0.0/22', name: 'Compute & K8s', vlan: 20, color: '#19A9B8' },
            { cidr: '10.10.4.0/23', name: 'Trusted Wi-Fi', vlan: 30, color: '#4cbc64' },
            { cidr: '10.10.6.0/24', name: 'Infra Mgmt', vlan: 10, color: '#58a9e9' },
            { cidr: '10.10.7.0/24', name: 'Unallocated', free: true },
          ]}
        />
      </div>
    ),
  },
  {
    slug: 'vlan-badge',
    title: 'VLAN & Trunk',
    category: 'addressing',
    meta: '802.1Q PVID · Tagged Trunk · 802.1ad QinQ',
    href: '/docs/ui/addressing/vlan-badge',
    keywords: 'vlan 802.1q pvid trunk qinq s-vlan tag badge',
    render: () => (
      <VlanTrunkBar
        interfaceName="po1"
        nativeVlan={{ vlan: 1, name: 'Untagged' }}
        taggedVlans={[
          { vlan: 10, name: 'Mgmt', color: '#58a9e9' },
          { vlan: 20, name: 'ZFS', color: '#19A9B8' },
          { vlan: 30, name: 'Wi-Fi', color: '#4cbc64' },
        ]}
      />
    ),
  },
  {
    slug: 'interface-tag',
    title: 'Interface Tag',
    category: 'addressing',
    meta: 'Physical · Sub-Interface · Virtual Tunnel',
    href: '/docs/ui/addressing/interface-tag',
    keywords: 'interface tag port ip cidr wireguard subinterface chip',
    render: () => (
      <div className="flex flex-wrap items-center justify-center gap-2">
        <InterfaceTag device="fw-01" name="ix0.20" ip="10.10.20.1/24" speed="10G" />
        <InterfaceTag device="edge" name="wg0" ip="100.64.0.1/32" virtual />
      </div>
    ),
  },
];

const REGISTRY_INIT_CMD =
  'npx shadcn@latest registry add @marrow=https://marrowdiagram.vercel.app/r/{name}.json';

/**
 * Full-width interactive Marrow UI Component Storefront (`/docs/ui`).
 * Framed inside a canonical `b4iTlAlqi` (`base-rhea`) `rounded-2xl` `--card` shell
 * using official `@base-ui/react` `Tabs`, `Input`, and `Button` controls.
 */
export function UiStorefront() {
  const [activeCategory, setActiveCategory] = useState<'all' | StorefrontCategoryKey>('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copy = async (text: string, id: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    }
  };

  const normalizedQuery = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return STOREFRONT_ITEMS.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = `${item.title} ${item.slug} ${item.meta} ${item.keywords}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [activeCategory, normalizedQuery]);

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = { all: STOREFRONT_ITEMS.length };
    for (const aisle of AISLES) {
      map[aisle.key] = STOREFRONT_ITEMS.filter((i) => i.category === aisle.key).length;
    }
    return map;
  }, []);

  const visibleAisles = useMemo(
    () =>
      AISLES.map((aisle) => ({
        aisle,
        items: filteredItems.filter((i) => i.category === aisle.key),
      })).filter((g) => g.items.length > 0),
    [filteredItems],
  );

  const renderProductCard = (
    item: StorefrontProductItem,
    columns: 2 | 3 | 5,
  ) => {
    const cli = `npx shadcn@latest add @marrow/${item.slug}`;
    const spanClass =
      columns === 2 && item.colSpan === 2 ? 'md:col-span-2' : '';

    return (
      <div
        key={item.slug}
        className={`group/card relative flex flex-col justify-between bg-background p-5 text-foreground transition-colors hover:bg-card/50 ${
          columns === 5 ? 'min-h-[180px]' : 'min-h-[224px]'
        } ${spanClass}`}
      >
        {/* Top Row: Mono Slug Chip + Official base-rhea Buttons */}
        <div className="flex items-center justify-between gap-2">
          <span className="truncate whitespace-nowrap rounded-lg bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
            {columns === 5 ? item.slug.replace(/-port$/, '') : `@marrow/${item.slug}`}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="outline"
              size={columns === 5 ? 'icon-xs' : 'xs'}
              onClick={() => void copy(cli, item.slug)}
              title={`Copy: ${cli}`}
              aria-label={`Copy install command for ${item.title}`}
              className="font-mono"
            >
              {copiedId === item.slug ? (
                columns === 5 ? (
                  <CheckIcon className="text-[#4cbc64]" />
                ) : (
                  <>
                    <CheckIcon data-icon="inline-start" className="text-[#4cbc64]" />
                    <span>Copied</span>
                  </>
                )
              ) : columns === 5 ? (
                <CopyIcon />
              ) : (
                <>
                  <CopyIcon data-icon="inline-start" />
                  <span>Add</span>
                </>
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon-xs"
              nativeButton={false}
              render={
                <Link
                  href={item.href}
                  title={`Inspect ${item.title}`}
                  aria-label={`Open ${item.title} page`}
                />
              }
            >
              <ArrowUpRightIcon />
            </Button>
          </div>
        </div>

        {/* Center Live Hardware / Component Specimen */}
        <div className="my-4 flex flex-1 w-full items-center justify-center overflow-x-auto">
          {item.render()}
        </div>

        {/* Bottom Product Name & Static Spec */}
        <div className="flex items-baseline justify-between gap-3 pt-1">
          <Link
            href={item.href}
            className="whitespace-nowrap text-xs font-semibold text-foreground hover:underline"
          >
            {item.title}
          </Link>
          <span className="truncate font-mono text-xs tabular-nums text-muted-foreground">
            {item.meta}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="not-prose my-4 overflow-hidden rounded-3xl border border-border bg-card text-card-foreground">
      {/* Storefront Row 1: Registry Setup Command + Official Input + base-rhea View Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card py-1.5 pr-1.5 pl-3.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void copy(REGISTRY_INIT_CMD, 'registry-init')}
          className="max-w-full font-mono text-xs text-muted-foreground hover:text-foreground"
          title="Copy shadcn registry configuration command"
        >
          <TerminalWindowIcon data-icon="inline-start" className="size-3.5 shrink-0" />
          <span className="truncate">{REGISTRY_INIT_CMD}</span>
          {copiedId === 'registry-init' ? (
            <CheckIcon data-icon="inline-end" className="size-3.5 shrink-0 text-[#4cbc64]" />
          ) : (
            <CopyIcon data-icon="inline-end" className="size-3.5 shrink-0 opacity-70" />
          )}
        </Button>

        <div className="flex items-center gap-2 ml-auto">
          {/* Official base-rhea Input */}
          <div className="relative flex items-center">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter components…"
              aria-label="Filter components"
              className="h-8 w-48 sm:w-56 rounded-xl pl-8 pr-7 text-xs md:text-xs"
            />
            {query && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute right-1 size-5"
              >
                <XIcon className="size-3" />
              </Button>
            )}
          </div>

          {/* Official base-rhea TabsList Grid ⇄ List Switcher */}
          <Tabs
            value={view}
            onValueChange={(v) => setView(v as 'grid' | 'list')}
            className="gap-0"
          >
            <TabsList className="h-8">
              <TabsTrigger
                value="list"
                aria-label="List view"
                title="List view"
                className="px-2.5 text-xs"
              >
                <RowsIcon className="size-3.5" />
              </TabsTrigger>
              <TabsTrigger
                value="grid"
                aria-label="Grid view"
                title="Grid view"
                className="px-2.5 text-xs"
              >
                <SquaresFourIcon className="size-3.5" />
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Storefront Row 2: Official base-rhea Category TabsList */}
      <div className="overflow-x-auto border-b border-border bg-card p-1.5">
        <Tabs
          value={activeCategory}
          onValueChange={(v) =>
            setActiveCategory(v as 'all' | StorefrontCategoryKey)
          }
          className="gap-0"
        >
          <TabsList className="h-8">
            {(
              [
                { key: 'all', label: 'All Components' },
                ...AISLES.map((a) => ({ key: a.key, label: a.label })),
              ] as const
            ).map((tab) => (
              <TabsTrigger
                key={tab.key}
                value={tab.key}
                className="px-3 text-xs"
              >
                <span>{tab.label}</span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {countsByCategory[tab.key]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Empty Filter State */}
      {visibleAisles.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 bg-background py-16 text-center">
          <span className="text-xs font-medium text-foreground">
            No components matching &ldquo;{query}&rdquo;
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery('');
              setActiveCategory('all');
            }}
          >
            Reset filters
          </Button>
        </div>
      ) : (
        /* Curated Storefront Aisle Shelves */
        <div className="divide-y divide-border">
          {visibleAisles.map(({ aisle, items }) => (
            <section key={aisle.key} aria-label={aisle.label}>
              {/* Shelf Header Strip on --card */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-2.5">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <Link
                    href={aisle.href}
                    className="whitespace-nowrap text-xs font-semibold text-foreground hover:underline"
                  >
                    {aisle.label}
                  </Link>
                  <span className="rounded-lg bg-muted px-1.5 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                    {items.length}
                  </span>
                  <span className="hidden sm:inline truncate text-xs text-muted-foreground">
                    {aisle.tagline}
                  </span>
                </div>

                <Button
                  variant="ghost"
                  size="xs"
                  nativeButton={false}
                  render={<Link href={aisle.href} />}
                  className="font-mono text-muted-foreground hover:text-foreground"
                >
                  <span>Explore aisle</span>
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </div>

              {view === 'grid' ? (
                <div
                  className={`grid gap-px bg-border ${
                    aisle.columns === 5
                      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                      : 'grid-cols-1 md:grid-cols-2'
                  }`}
                >
                  {items.map((item) => renderProductCard(item, aisle.columns))}
                </div>
              ) : (
                <div className="divide-y divide-border bg-background text-foreground">
                  {items.map((item) => {
                    const cli = `npx shadcn@latest add @marrow/${item.slug}`;
                    return (
                      <div
                        key={item.slug}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 px-5 py-4 transition-colors hover:bg-card/50"
                      >
                        <div className="flex items-center overflow-x-auto min-w-0 py-1">
                          {item.render()}
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <div className="flex flex-col sm:items-end">
                            <Link
                              href={item.href}
                              className="text-xs font-semibold text-foreground hover:underline"
                            >
                              {item.title}
                            </Link>
                            <span className="font-mono text-xs tabular-nums text-muted-foreground">
                              {item.meta}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => void copy(cli, `list-${item.slug}`)}
                              className="font-mono"
                            >
                              {copiedId === `list-${item.slug}` ? (
                                <CheckIcon data-icon="inline-start" className="text-[#4cbc64]" />
                              ) : (
                                <CopyIcon data-icon="inline-start" />
                              )}
                              <span>Add</span>
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon-xs"
                              nativeButton={false}
                              render={
                                <Link
                                  href={item.href}
                                  title={`Open ${item.title}`}
                                  aria-label={`Open ${item.title}`}
                                />
                              }
                            >
                              <ArrowUpRightIcon />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
