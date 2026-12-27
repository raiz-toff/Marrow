'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowsOutSimpleIcon,
  ColumnsIcon,
  CommandIcon,
  GraphIcon,
  HardDrivesIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  MoonIcon,
  PlusIcon,
  PushPinIcon,
  PushPinSlashIcon,
  RowsIcon,
  ShareNetworkIcon,
  ShieldCheckIcon,
  SquaresFourIcon,
  SunIcon,
  TableIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from '@/components/ui/menubar';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import { Separator } from '@/components/ui/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export type MarrowShellVariant =
  | 'workbench'
  | 'inspector'
  | 'collapsed'
  | 'minimal';

type SampleDeviceId = 'edge-fw' | 'core-sw' | 'pve-01';

interface InspectorSlot {
  id: SampleDeviceId;
  pinned: boolean;
}

interface SampleDevice {
  id: SampleDeviceId;
  name: string;
  role: string;
  tier: string;
  zone: string;
  ip: string;
  status: 'Up' | 'Degraded';
  interfaces: Array<[string, string, string]>;
  neighbors: Array<[SampleDeviceId, string, string]>;
  customFields: Array<[string, string]>;
  config: string;
}

const SAMPLE_DEVICES: Record<SampleDeviceId, SampleDevice> = {
  'edge-fw': {
    id: 'edge-fw',
    name: 'edge-fw',
    role: 'Firewall',
    tier: 'Edge',
    zone: 'Perimeter',
    ip: '10.10.10.1',
    status: 'Up',
    interfaces: [
      ['wan0', 'WAN', '198.51.100.14/29'],
      ['eth1.10', '10', '10.10.10.1/24'],
      ['eth1.20', '20', '10.10.20.1/24'],
    ],
    neighbors: [['core-sw', 'eth1 → sfp-sfpplus1', 'Trunk · 10G']],
    customFields: [
      ['Model', 'DEC2752 1U Rack'],
      ['HA State', 'CARP Primary'],
      ['Throughput', '10 Gbps NAT'],
    ],
    config: `set interfaces ethernet eth1 vif 10 address 10.10.10.1/24\nset firewall name WAN_IN default-action drop`,
  },
  'core-sw': {
    id: 'core-sw',
    name: 'core-sw',
    role: 'Switch',
    tier: 'Core',
    zone: 'Server Rack',
    ip: '10.10.10.2',
    status: 'Up',
    interfaces: [
      ['sfp-sfpplus1', '10', '10.10.10.2/24'],
      ['sfp-sfpplus2', '20', '10.10.20.2/24'],
      ['sfp-sfpplus3', '30', '10.10.30.2/24'],
    ],
    neighbors: [
      ['edge-fw', 'sfp-sfpplus1 → eth1', 'Trunk · 10G'],
      ['pve-01', 'sfp-sfpplus2 → ens1f0', 'Trunk · 10G'],
    ],
    customFields: [
      ['Model', 'CRS317-1G-16S+'],
      ['Firmware', 'RouterOS 7.16'],
      ['Power Draw', '24 W idle'],
    ],
    config: `interface TenGigabitEthernet1/0/1\n description Uplink to edge-fw\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30`,
  },
  'pve-01': {
    id: 'pve-01',
    name: 'pve-01',
    role: 'Server',
    tier: 'Compute',
    zone: 'Server Rack',
    ip: '10.10.10.11',
    status: 'Up',
    interfaces: [
      ['ens1f0', '10,20,30', 'Trunk · 10G'],
      ['vmbr10', '10', '10.10.10.11/24'],
    ],
    neighbors: [['core-sw', 'ens1f0 → sfp-sfpplus2', 'Trunk · 10G']],
    customFields: [
      ['CPU', 'Core i9-13900H'],
      ['Memory', '96 GB DDR5'],
      ['Cluster', 'Quorum Node 1'],
    ],
    config: `auto vmbr10\niface vmbr10 inet static\n  address 10.10.10.11/24\n  gateway 10.10.10.1`,
  },
};

/** Marrow's OM3/OM4 aqua cleaved-fibre mark (matches packages/site/src/chrome/fibre.ts). */
function FibreMark({ height = 16 }: { height?: number }) {
  const width = (18 * height) / 9;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 18 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1" y="0" width="9" height="1" fill="#19A9B8" />
      <rect x="0" y="1" width="10" height="2" fill="#19A9B8" />
      <rect x="10" y="2" width="4" height="1" fill="#3f3f46" />
      <rect x="0" y="3" width="1" height="3" fill="#19A9B8" />
      <rect x="1" y="3" width="12" height="3" fill="#ffffff" />
      <rect x="13" y="3" width="1" height="3" fill="#3f3f46" />
      <rect x="15" y="3" width="1" height="3" fill="#19A9B8" />
      <rect x="17" y="4" width="1" height="1" fill="#19A9B8" />
      <rect x="0" y="6" width="10" height="2" fill="#19A9B8" />
      <rect x="10" y="6" width="4" height="1" fill="#3f3f46" />
      <rect x="1" y="8" width="9" height="1" fill="#19A9B8" />
    </svg>
  );
}

function DeviceInspectorPane({
  device,
  pinned,
  isDual,
  showOrientationToggle,
  splitOrientation,
  onTogglePin,
  onToggleOrientation,
  onSelectPeer,
  onComparePeer,
  onClose,
}: {
  device: SampleDevice;
  pinned: boolean;
  isDual: boolean;
  showOrientationToggle?: boolean;
  splitOrientation: 'horizontal' | 'vertical';
  onTogglePin: () => void;
  onToggleOrientation?: () => void;
  onSelectPeer: (peerId: SampleDeviceId) => void;
  onComparePeer: (peerId: SampleDeviceId) => void;
  onClose: () => void;
}) {
  const LeadIcon =
    device.role === 'Firewall'
      ? ShieldCheckIcon
      : device.role === 'Server'
        ? HardDrivesIcon
        : ShareNetworkIcon;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-3.5">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold text-foreground">
            {device.name}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {device.role} · {device.zone}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {showOrientationToggle && isDual && onToggleOrientation && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Toggle split orientation"
                    onClick={onToggleOrientation}
                  />
                }
              >
                {splitOrientation === 'horizontal' ? (
                  <RowsIcon />
                ) : (
                  <ColumnsIcon />
                )}
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {splitOrientation === 'horizontal'
                  ? 'Stack top / bottom'
                  : 'Split side by side'}
              </TooltipContent>
            </Tooltip>
          )}

          {/* Per-pane Pin / Unpin toggle — ALWAYS visible and clickable in both single & dual mode */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant={pinned ? 'secondary' : 'ghost'}
                  size="icon-xs"
                  aria-label={
                    pinned ? `Unpin ${device.name}` : `Pin ${device.name}`
                  }
                  aria-pressed={pinned}
                  onClick={onTogglePin}
                />
              }
            >
              {pinned ? (
                <PushPinIcon weight="fill" />
              ) : (
                <PushPinIcon />
              )}
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {pinned
                ? 'Unpin pane'
                : 'Pin pane (clicking another node opens beside it)'}
            </TooltipContent>
          </Tooltip>

          {/* Per-pane Close button — ALWAYS closes this exact pane immediately, even if pinned */}
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={`Close ${device.name}`}
            onClick={onClose}
          >
            <XIcon />
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col">
        <div className="px-3 pt-2.5">
          <TabsList className="w-full justify-start overflow-x-auto [scrollbar-width:none]">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="interfaces">Interfaces</TabsTrigger>
            <TabsTrigger value="neighbors">Neighbors</TabsTrigger>
            <TabsTrigger value="metadata">Custom Fields</TabsTrigger>
            <TabsTrigger value="config">Config</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent
          value="overview"
          className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3"
        >
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground">
              <LeadIcon className="size-4.5" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex h-5.5 items-center gap-1.5 rounded-2xl bg-[#4cbc64]/12 px-2.5 text-xs font-medium text-[#1f883d] dark:text-[#4cbc64]">
                <span className="size-1.5 rounded-full bg-[#4cbc64]" />
                {device.status}
              </span>
              <code className="inline-flex h-5.5 items-center rounded-lg border border-border bg-muted px-2 font-mono text-xs tabular-nums text-foreground">
                {device.ip}
              </code>
            </div>
          </div>

          <dl className="grid grid-cols-[84px_1fr] text-xs">
            {[
              ['Device ID', device.id, true],
              ['Role', device.role, false],
              ['Tier', device.tier, false],
              ['Zone', device.zone, false],
            ].map(([label, val, mono]) => (
              <React.Fragment key={String(label)}>
                <dt className="border-b border-border/60 py-2 text-muted-foreground last-of-type:border-b-0">
                  {label}
                </dt>
                <dd
                  className={`border-b border-border/60 py-2 text-foreground last-of-type:border-b-0 ${
                    mono ? 'font-mono tabular-nums' : ''
                  }`}
                >
                  {val}
                </dd>
              </React.Fragment>
            ))}
          </dl>
        </TabsContent>

        <TabsContent
          value="interfaces"
          className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3"
        >
          <div className="divide-y divide-border/60 text-xs">
            {device.interfaces.map(([name, vlan, ip]) => (
              <div
                key={name}
                className="flex items-center justify-between gap-2 py-2"
              >
                <span className="truncate font-mono text-foreground">
                  {name}
                </span>
                <span className="shrink-0 font-mono tabular-nums text-muted-foreground">
                  {vlan === 'WAN' ? ip : `VLAN ${vlan} · ${ip}`}
                </span>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent
          value="neighbors"
          className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3"
        >
          <div className="flex flex-col gap-1.5 text-xs">
            {device.neighbors.map(([peer, ports, meta]) => (
              <div
                key={peer}
                className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => onSelectPeer(peer)}
                  className="flex min-w-0 flex-1 flex-col gap-0.5 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{peer}</span>
                    <span className="text-muted-foreground">{meta}</span>
                  </div>
                  <span className="truncate font-mono tabular-nums text-muted-foreground">
                    {ports}
                  </span>
                </button>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => onComparePeer(peer)}
                >
                  Compare
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent
          value="metadata"
          className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3"
        >
          <dl className="grid grid-cols-[96px_1fr] text-xs">
            {device.customFields.map(([k, v]) => (
              <React.Fragment key={k}>
                <dt className="border-b border-border/60 py-2 text-muted-foreground last-of-type:border-b-0">
                  {k}
                </dt>
                <dd className="border-b border-border/60 py-2 text-foreground last-of-type:border-b-0">
                  {v}
                </dd>
              </React.Fragment>
            ))}
          </dl>
        </TabsContent>

        <TabsContent
          value="config"
          className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3"
        >
          <pre className="overflow-x-auto rounded-xl border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground">
            {device.config}
          </pre>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function MarrowAppShell({
  variant = 'workbench',
}: {
  variant?: MarrowShellVariant;
}) {
  const isMobile = useIsMobile();
  const [slots, setSlots] = useState<InspectorSlot[]>(
    variant === 'inspector' ? [{ id: 'core-sw', pinned: false }] : [],
  );
  const [splitOrientation, setSplitOrientation] = useState<
    'horizontal' | 'vertical'
  >('vertical');
  const [singleWidth, setSingleWidth] = useState(340);
  const [dualWidth, setDualWidth] = useState(660);
  const [isResizing, setIsResizing] = useState(false);
  const dragRef = useRef<{ startX: number; startW: number; dual: boolean } | null>(
    null,
  );
  const [labelsOn, setLabelsOn] = useState(true);
  const [portsOn, setPortsOn] = useState(false);
  const [minimapOn, setMinimapOn] = useState(true);
  const [isDark, setIsDark] = useState(false);

  const inspectorOpen = slots.length > 0;
  const isDual = slots.length === 2;
  const activeWidth =
    isDual && splitOrientation === 'horizontal' ? dualWidth : singleWidth;

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  useEffect(() => {
    if (!isResizing) return;
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const maxW = Math.max(360, Math.round(window.innerWidth * 0.64));
      const minW = d.dual && splitOrientation === 'horizontal' ? 460 : 280;
      const next = Math.min(maxW, Math.max(minW, d.startW + (d.startX - e.clientX)));
      if (d.dual && splitOrientation === 'horizontal') setDualWidth(next);
      else setSingleWidth(next);
    };
    const onUp = () => {
      dragRef.current = null;
      setIsResizing(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isResizing, splitOrientation]);

  const handleSelectNode = (id: SampleDeviceId, shiftKey: boolean) => {
    setSlots((curr) => {
      if (isMobile) {
        return curr.length === 1 && curr[0]?.id === id
          ? []
          : [{ id, pinned: false }];
      }
      if (curr.length === 0) {
        return [{ id, pinned: false }];
      }
      // Shift+click on an already-open device removes that pane (or closes if only 1)
      const existingIdx = curr.findIndex((s) => s.id === id);
      if (existingIdx !== -1) {
        if (shiftKey) {
          return curr.filter((s) => s.id !== id);
        }
        return curr;
      }
      // 1 pane open:
      if (curr.length === 1) {
        const first = curr[0]!;
        if (shiftKey || first.pinned) {
          return [first, { id, pinned: false }];
        }
        return [{ id, pinned: false }];
      }
      // 2 panes open ([a, b]):
      const [a, b] = [curr[0]!, curr[1]!];
      if (a.pinned && !b.pinned) return [a, { id, pinned: false }];
      if (!a.pinned && b.pinned) return [{ id, pinned: false }, b];
      if (shiftKey || (a.pinned && b.pinned)) return [a, { id, pinned: false }];
      return [{ id, pinned: false }];
    });
  };

  const handleTogglePinSlot = (id: SampleDeviceId) => {
    setSlots((curr) =>
      curr.map((s) => (s.id === id ? { ...s, pinned: !s.pinned } : s)),
    );
  };

  const handleComparePeer = (sourceId: SampleDeviceId, peerId: SampleDeviceId) => {
    setSlots((curr) => {
      if (curr.some((s) => s.id === peerId)) return curr;
      const source = curr.find((s) => s.id === sourceId) ?? {
        id: sourceId,
        pinned: false,
      };
      return [source, { id: peerId, pinned: false }];
    });
  };

  const handleCloseSlot = (id: SampleDeviceId) => {
    setSlots((curr) => curr.filter((s) => s.id !== id));
  };

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
  };

  return (
    <SidebarProvider
      defaultOpen={variant !== 'collapsed'}
      className="h-dvh overflow-hidden"
    >
      {/* Recessed borderless gutter Sidebar (variant="inset", Sheet on mobile) */}
      <Sidebar variant="inset">
        <SidebarHeader className="gap-2.5 p-3">
          <div className="flex flex-col gap-0.5 px-1">
            <span className="text-[13px] font-semibold text-sidebar-foreground">
              Lab Overview
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              12 devices · 16 links
            </span>
          </div>

          {/* Official shadcn base-rhea Menubar */}
          <Menubar className="w-full bg-background">
            <MenubarMenu>
              <MenubarTrigger className="flex-1 justify-center text-xs">
                View
              </MenubarTrigger>
              <MenubarContent align="start" className="w-48">
                <MenubarCheckboxItem
                  checked={labelsOn}
                  onCheckedChange={setLabelsOn}
                >
                  Device labels
                </MenubarCheckboxItem>
                <MenubarCheckboxItem
                  checked={portsOn}
                  onCheckedChange={setPortsOn}
                >
                  Port labels
                </MenubarCheckboxItem>
                <MenubarCheckboxItem
                  checked={minimapOn}
                  onCheckedChange={setMinimapOn}
                >
                  Minimap
                </MenubarCheckboxItem>
              </MenubarContent>
            </MenubarMenu>

            <MenubarMenu>
              <MenubarTrigger className="flex-1 justify-center text-xs">
                Export
              </MenubarTrigger>
              <MenubarContent align="center" className="w-44">
                <MenubarItem>Export PNG</MenubarItem>
                <MenubarItem>Export SVG</MenubarItem>
              </MenubarContent>
            </MenubarMenu>

            <MenubarMenu>
              <MenubarTrigger className="flex-1 justify-center text-xs">
                Help
              </MenubarTrigger>
              <MenubarContent align="end" className="w-48">
                <MenubarItem>
                  Keyboard shortcuts
                  <MenubarShortcut>?</MenubarShortcut>
                </MenubarItem>
                <MenubarSeparator />
                <MenubarItem>About diagram</MenubarItem>
              </MenubarContent>
            </MenubarMenu>
          </Menubar>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Browse</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive>
                    <GraphIcon />
                    <span>Overview</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge className="font-mono tabular-nums">
                    12
                  </SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <SquaresFourIcon />
                    <span>Zones</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge className="font-mono tabular-nums">
                    4
                  </SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <TableIcon />
                    <span>Inventory</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge className="font-mono tabular-nums">
                    12
                  </SidebarMenuBadge>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Networks</SidebarGroupLabel>
            <SidebarGroupContent>
              <div className="flex flex-col gap-0.5 px-1">
                {[
                  ['#58a9e9', 'Infra', '10.10.10.0/24'],
                  ['#4cbc64', 'Workloads', '10.10.20.0/24'],
                  ['#f2af54', 'IoT', '10.10.40.0/24'],
                ].map(([color, label, cidr]) => (
                  <button
                    key={label}
                    type="button"
                    className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <span
                      className="size-1.75 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="flex-1 truncate">{label}</span>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground/80">
                      {cidr}
                    </span>
                  </button>
                ))}
              </div>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Legend</SidebarGroupLabel>
            <SidebarGroupContent>
              <ul className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 px-2 pt-0.5 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.75">
                  <span className="size-1.75 rounded-full bg-[#4cbc64]" />
                  Up
                </li>
                <li className="flex items-center gap-1.75">
                  <span className="size-1.75 rounded-full bg-[#f2af54]" />
                  Degraded
                </li>
                <li className="flex items-center gap-1.75">
                  <span className="size-1.75 rounded-full bg-[#fc7145]" />
                  Down
                </li>
                <li className="flex items-center gap-1.75">
                  <span className="size-1.75 rounded-full bg-[#737373]" />
                  Planned
                </li>
              </ul>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border px-3.5 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <FibreMark height={14} />
            <span>Marrow</span>
          </div>
        </SidebarFooter>
      </Sidebar>

      {/* Inset Workspace Stage Card (base-rhea rounded-2xl + border) */}
      <SidebarInset className="overflow-hidden border border-border">
        {/* Top Command Bar (exact match to compiler commandBar) */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger />
            <Separator
              orientation="vertical"
              className="mr-0.5 data-vertical:h-4 data-vertical:self-auto"
            />
            <div className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight text-foreground">
              <FibreMark height={16} />
              <span className="hidden sm:inline">Marrow</span>
            </div>
            <span className="text-muted-foreground/60 select-none">/</span>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:inline-flex">
                  <BreadcrumbLink href="#">Homelab</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:inline-flex" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Overview</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex font-normal text-muted-foreground"
            >
              <MagnifyingGlassIcon data-icon="inline-start" />
              <span>Search devices…</span>
              <Kbd className="ml-1.5">Ctrl K</Kbd>
            </Button>

            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title="Toggle color theme"
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </Button>
          </div>
        </header>

        {/* Stage */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <div
            onClick={() => setSlots([])}
            className="relative flex min-w-0 flex-1 items-center justify-center"
            style={{
              backgroundImage:
                'radial-gradient(var(--border) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            {/* Three connected sample devices: click to inspect, Pin or Shift+click to compare any two */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-4"
            >
              {(['edge-fw', 'core-sw', 'pve-01'] as const).map((id, idx) => {
                const dev = SAMPLE_DEVICES[id];
                const slot = slots.find((s) => s.id === id);
                const selected = Boolean(slot);
                const NodeIcon =
                  dev.role === 'Firewall'
                    ? ShieldCheckIcon
                    : dev.role === 'Server'
                      ? HardDrivesIcon
                      : ShareNetworkIcon;
                return (
                  <React.Fragment key={id}>
                    {idx > 0 && (
                      <div className="flex items-center">
                        <div className="h-0.5 w-10 bg-border" />
                        {portsOn && (
                          <span className="rounded-lg border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                            10G
                          </span>
                        )}
                        <div className="h-0.5 w-10 bg-border" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleSelectNode(id, e.shiftKey)}
                      aria-pressed={selected}
                      title="Click to inspect · Shift+click or Pin to compare two devices"
                      className="group flex flex-col items-center gap-1.5 cursor-pointer focus-visible:outline-none"
                    >
                      <span
                        className={`relative flex size-15 items-center justify-center rounded-2xl border bg-card transition-colors ${
                          selected
                            ? 'border-[#0B7480] ring-2 ring-[#0B7480]/25 dark:border-[#19A9B8] dark:ring-[#19A9B8]/25'
                            : 'border-border group-hover:border-muted-foreground'
                        }`}
                      >
                        <NodeIcon className="size-6 text-foreground" />
                        <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-[#4cbc64] ring-2 ring-background" />
                      </span>
                      {labelsOn && (
                        <span className="text-xs font-medium text-foreground">
                          {dev.name}
                        </span>
                      )}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Bottom-right Minimap (left of Camera Controls, matching compiler chrome) */}
            {minimapOn && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="hidden sm:flex absolute right-13 bottom-3 h-20 w-32 items-end rounded-2xl border border-border bg-card p-2.5 text-xs text-muted-foreground shadow-2xs"
              >
                Minimap
              </div>
            )}

            {/* Bottom-right Camera Controls */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-3 bottom-3 flex flex-col gap-0.5 rounded-2xl border border-border bg-card p-1 shadow-2xs"
            >
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-xl"
                      aria-label="Zoom in"
                    />
                  }
                >
                  <PlusIcon />
                </TooltipTrigger>
                <TooltipContent side="left">Zoom in</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-xl"
                      aria-label="Zoom out"
                    />
                  }
                >
                  <MinusIcon />
                </TooltipTrigger>
                <TooltipContent side="left">Zoom out</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-xl"
                      aria-label="Fit view"
                    />
                  }
                >
                  <ArrowsOutSimpleIcon />
                </TooltipTrigger>
                <TooltipContent side="left">Fit view</TooltipContent>
              </Tooltip>

              <Separator className="my-0.5" />

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-xl"
                      aria-label="Command center"
                    />
                  }
                >
                  <CommandIcon />
                </TooltipTrigger>
                <TooltipContent side="left">Command center</TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Phone In-Card Bottom Drawer Inspector (< 768px, non-modal inside curved stage card) */}
          {isMobile && inspectorOpen && slots[0] && (
            <aside
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-0 z-30 flex h-[56%] flex-col overflow-hidden rounded-t-2xl border-t border-border bg-card shadow-sm"
            >
              <div className="flex h-6 shrink-0 items-center justify-center pt-2">
                <span className="h-1.5 w-11 rounded-full bg-border" />
              </div>
              <div className="flex shrink-0 flex-col border-b border-border px-4 pb-2 pt-0.5">
                <span className="text-sm font-semibold text-foreground">
                  {SAMPLE_DEVICES[slots[0].id].name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {SAMPLE_DEVICES[slots[0].id].role} ·{' '}
                  {SAMPLE_DEVICES[slots[0].id].zone}
                </span>
              </div>
              <Tabs
                defaultValue="overview"
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="px-3 pt-2">
                  <TabsList className="w-full justify-start overflow-x-auto [scrollbar-width:none]">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="interfaces">Interfaces</TabsTrigger>
                    <TabsTrigger value="neighbors">Neighbors</TabsTrigger>
                    <TabsTrigger value="metadata">Custom Fields</TabsTrigger>
                    <TabsTrigger value="config">Config</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent
                  value="overview"
                  className="min-h-0 flex-1 overflow-y-auto px-4 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 pb-2">
                    <span className="inline-flex h-5.5 items-center gap-1.5 rounded-2xl bg-[#4cbc64]/12 px-2.5 font-medium text-[#1f883d] dark:text-[#4cbc64]">
                      <span className="size-1.5 rounded-full bg-[#4cbc64]" />
                      {SAMPLE_DEVICES[slots[0].id].status}
                    </span>
                    <code className="inline-flex h-5.5 items-center rounded-lg border border-border bg-muted px-2 font-mono tabular-nums text-foreground">
                      {SAMPLE_DEVICES[slots[0].id].ip}
                    </code>
                  </div>
                </TabsContent>
                <TabsContent
                  value="interfaces"
                  className="min-h-0 flex-1 overflow-y-auto px-4 py-2.5 text-xs"
                >
                  <div className="divide-y divide-border/60">
                    {SAMPLE_DEVICES[slots[0].id].interfaces.map(
                      ([name, vlan, ip]) => (
                        <div
                          key={name}
                          className="flex items-center justify-between gap-2 py-1.5"
                        >
                          <span className="font-mono text-foreground">
                            {name}
                          </span>
                          <span className="font-mono tabular-nums text-muted-foreground">
                            {vlan === 'WAN' ? ip : `VLAN ${vlan} · ${ip}`}
                          </span>
                        </div>
                      ),
                    )}
                  </div>
                </TabsContent>
                <TabsContent
                  value="neighbors"
                  className="min-h-0 flex-1 overflow-y-auto px-4 py-2.5 text-xs"
                >
                  <div className="flex flex-col gap-1.5">
                    {SAMPLE_DEVICES[slots[0].id].neighbors.map(
                      ([peer, ports, meta]) => (
                        <div
                          key={peer}
                          className="flex items-center justify-between rounded-xl border border-border px-3 py-1.5"
                        >
                          <span className="font-medium text-foreground">
                            {peer}
                          </span>
                          <span className="font-mono text-muted-foreground">
                            {ports} · {meta}
                          </span>
                        </div>
                      ),
                    )}
                  </div>
                </TabsContent>
                <TabsContent
                  value="metadata"
                  className="min-h-0 flex-1 overflow-y-auto px-4 py-2.5 text-xs"
                >
                  <dl className="grid grid-cols-[96px_1fr]">
                    {SAMPLE_DEVICES[slots[0].id].customFields.map(([k, v]) => (
                      <React.Fragment key={k}>
                        <dt className="border-b border-border/60 py-1.5 text-muted-foreground last-of-type:border-b-0">
                          {k}
                        </dt>
                        <dd className="border-b border-border/60 py-1.5 text-foreground last-of-type:border-b-0">
                          {v}
                        </dd>
                      </React.Fragment>
                    ))}
                  </dl>
                </TabsContent>
                <TabsContent
                  value="config"
                  className="min-h-0 flex-1 overflow-y-auto px-4 py-2.5 text-xs"
                >
                  <pre className="overflow-x-auto rounded-xl border border-border bg-background p-2.5 font-mono text-xs text-foreground">
                    {SAMPLE_DEVICES[slots[0].id].config}
                  </pre>
                </TabsContent>
              </Tabs>
              <div className="shrink-0 border-t border-border bg-card px-4 py-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setSlots([])}
                >
                  Close
                </Button>
              </div>
            </aside>
          )}
        </div>
      </SidebarInset>

      {/* Outer Gutter Resize Handle between Diagram Card & Inspector Card */}
      {!isMobile && inspectorOpen && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize inspector"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragRef.current = {
              startX: e.clientX,
              startW: activeWidth,
              dual: isDual,
            };
            setIsResizing(true);
          }}
          className="group relative -ml-2 z-20 flex h-dvh w-2 shrink-0 cursor-col-resize items-center justify-center select-none touch-none after:absolute after:inset-y-0 after:-inset-x-1"
        >
          <div className="h-7 w-1 rounded-lg bg-border transition-colors group-hover:bg-muted-foreground/60" />
        </div>
      )}

      {/* Desktop / Tablet Resizable Single & Dual-Device Sibling Inspector Card */}
      {!isMobile && (
        <aside
          aria-hidden={!inspectorOpen}
          style={{ width: inspectorOpen ? `${activeWidth}px` : '0px' }}
          className={`my-2 flex h-[calc(100dvh-16px)] shrink-0 flex-col overflow-hidden rounded-2xl bg-background text-foreground ${
            isResizing
              ? ''
              : 'transition-[width,margin,opacity,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]'
          } ${
            inspectorOpen
              ? 'mr-2 border border-border opacity-100 shadow-sm'
              : 'mr-0 pointer-events-none border-0 border-transparent opacity-0 shadow-none'
          }`}
        >
          <div
            style={{ minWidth: `${activeWidth}px` }}
            className="flex h-full flex-col"
          >
            {slots.length === 1 && slots[0] && (
              <DeviceInspectorPane
                key={slots[0].id}
                device={SAMPLE_DEVICES[slots[0].id]}
                pinned={slots[0].pinned}
                isDual={false}
                splitOrientation={splitOrientation}
                onTogglePin={() => handleTogglePinSlot(slots[0]!.id)}
                onSelectPeer={(peerId) => handleSelectNode(peerId, false)}
                onComparePeer={(peerId) =>
                  handleComparePeer(slots[0]!.id, peerId)
                }
                onClose={() => handleCloseSlot(slots[0]!.id)}
              />
            )}

            {slots.length === 2 && slots[0] && slots[1] && (
              <ResizablePanelGroup
                orientation={splitOrientation}
                className="h-full w-full"
              >
                <ResizablePanel defaultSize="50%" minSize="30%">
                  <DeviceInspectorPane
                    key={slots[0].id}
                    device={SAMPLE_DEVICES[slots[0].id]}
                    pinned={slots[0].pinned}
                    isDual
                    showOrientationToggle
                    splitOrientation={splitOrientation}
                    onTogglePin={() => handleTogglePinSlot(slots[0]!.id)}
                    onToggleOrientation={() =>
                      setSplitOrientation((o) =>
                        o === 'horizontal' ? 'vertical' : 'horizontal',
                      )
                    }
                    onSelectPeer={(peerId) => handleSelectNode(peerId, false)}
                    onComparePeer={(peerId) =>
                      handleComparePeer(slots[0]!.id, peerId)
                    }
                    onClose={() => handleCloseSlot(slots[0]!.id)}
                  />
                </ResizablePanel>

                <ResizableHandle withHandle />

                <ResizablePanel defaultSize="50%" minSize="30%">
                  <DeviceInspectorPane
                    key={slots[1].id}
                    device={SAMPLE_DEVICES[slots[1].id]}
                    pinned={slots[1].pinned}
                    isDual
                    splitOrientation={splitOrientation}
                    onTogglePin={() => handleTogglePinSlot(slots[1]!.id)}
                    onSelectPeer={(peerId) => handleSelectNode(peerId, false)}
                    onComparePeer={(peerId) =>
                      handleComparePeer(slots[1]!.id, peerId)
                    }
                    onClose={() => handleCloseSlot(slots[1]!.id)}
                  />
                </ResizablePanel>
              </ResizablePanelGroup>
            )}
          </div>
        </aside>
      )}
    </SidebarProvider>
  );
}
