'use client';

import React, { useContext, useMemo, useState } from 'react';
import {
  ArrowRightIcon,
  LightningIcon,
  PushPinSimpleIcon,
} from '@phosphor-icons/react';
import { cn, type DeviceStatus, type LinkMode } from '../lib/utils.js';
import {
  RackCabinetSlotContext,
  fromNetBoxDeviceType,
  normalizeNetBoxMedia,
  type CanonicalPortMedia,
  type HardwareFace,
  type HardwareFormFactor,
  type NetBoxDeviceTypeInput,
  type PortAnchorMap,
  type PortNumberingOrder,
  type RackUnitHeight,
} from './hardware-defs.js';
import {
  PortBank,
  computePortBankLayout,
  type PortVlanPip,
} from './port-cassette.js';
import {
  ChassisFrame,
  LcmScreenBay,
  PsuModuleBay,
  StatusLedCluster,
  VentGrilleBay,
  resolveChassisEnvelope,
  type LedIndicatorItem,
} from './chassis-frame.js';
import { Rj45Port } from './rj45-port.js';
import { SfpPort } from './sfp-port.js';
import { QsfpPort } from './qsfp-port.js';
import { PonPort } from './pon-port.js';
import { ConsolePort } from './console-port.js';
import { UsbCPort } from './usb-c-port.js';
import { SerialPort } from './serial-port.js';
import { PowerPort } from './power-port.js';
import { WirelessPort } from './wireless-port.js';
import { VirtualPort } from './virtual-port.js';

export type SwitchPreset =
  | '24x-rj45-4x-sfp+'
  | '48x-rj45-4x-sfp28'
  | '16x-poe-lcm-2x-sfp+'
  | '16x-sfp+-spine'
  | '32x-qsfp28-spine'
  | '10in-8x-rj45-2x-sfp+'
  | 'desktop-8x-poe'
  | 'din-rail-6x-industrial';

export interface SwitchModuleSpec {
  id?: string;
  kind: 'ports' | 'lcm' | 'leds' | 'console' | 'psu' | 'vent';
  /** Media slug (accepts Marrow slugs `'rj45'`, `'sfp+'`, `'qsfp28'` or NetBox slugs `'1000base-t'`, `'10gbase-x-sfpp'`, `'100gbase-x-qsfp28'`). */
  media?: string;
  count?: number;
  rows?: 1 | 2;
  numbering?: PortNumberingOrder;
  startIndex?: number;
  labelPrefix?: string;
  poe?: boolean | 'af' | 'at' | 'bt';
  align?: 'left' | 'right';
  width?: number;
  lcmMode?: 'poe' | 'routing' | 'throughput' | 'ha' | 'system';
  primaryMetric?: string;
  secondaryMetric?: string;
  leds?: readonly LedIndicatorItem[];
  watts?: string;
  inlet?: 'c14' | 'dc-terminal';
  fans?: 0 | 1 | 2 | 3 | 4;
}

export interface SwitchPortAssignment {
  /** 1-based port index (`1..N`) or explicit port name (`"S1"`, `"Q1"`, `"Gi1/0/1"`). */
  port: number | string;
  /** Optional interface alias (`"Gi1/0/23"`, `"et-0/0/1"`). */
  name?: string;
  /** Connected neighbor device (`"fw-01"`, `"leaf-02"`). */
  peer?: string;
  /** Connected neighbor interface (`"ix0"`, `"eth0"`). */
  peerPort?: string;
  /** Link mode (`"access"`, `"trunk"`, `"routed"`). */
  mode?: LinkMode;
  /** Primary VLAN ID. */
  vlan?: number | string;
  /** Signal color override hex. */
  color?: string;
  /** Trunk VLAN segments. */
  vlans?: readonly (PortVlanPip | string)[];
  /** Operational link status. @default "up" */
  status?: DeviceStatus;
  /** Line rate (`"1G"`, `"2.5G"`, `"10G"`, `"25G"`, `"100G"`). */
  speed?: string;
  /** IEEE 802.3 PoE capability tier (`"af"`, `"at"`, `"bt"`, or `true`). */
  poe?: boolean | 'af' | 'at' | 'bt';
  /** Optical transceiver SKU (`"10G-SR"`, `"100G-CWDM4"`). */
  transceiver?: string;
  /** Whether a link/cable is active on this port. @default true */
  connected?: boolean;
  /** Management-only / reserved port. */
  reserved?: boolean;
}

export interface SwitchUnitProps extends React.ComponentProps<'div'> {
  /** Level 1: Turnkey industry hardware preset. @default "24x-rj45-4x-sfp+" */
  preset?: SwitchPreset;
  /** Override chassis form factor (defaults to preset's physical enclosure). */
  formFactor?: HardwareFormFactor;
  /** Width span for `rack-19in` (`"full"` or `"half"`). @default "full" */
  span?: 'full' | 'half';
  /** Linear rack U height (`1..4`). @default 1 */
  u?: RackUnitHeight;
  /** Render front port/OLED face or rear redundant PSU/fan/DIN-latch face. @default "front" */
  face?: HardwareFace;
  /** Vendor silkscreen stamp (`"MARROW"`, `"ARISTA"`, `"CISCO"`). */
  vendor?: string;
  /** Model silkscreen stamp (`"SW-24P-10G"`, `"DCS-7050SX3"`). */
  model?: string;
  /** Level 2A: Declarative interior bay modules (overrides preset modules when provided). */
  modules?: readonly SwitchModuleSpec[];
  /** Level 2B: Direct NetBox `devicetype-library` YAML/JSON definition object. */
  netboxDeviceType?: NetBoxDeviceTypeInput;
  /** Sparse per-port live circuit & VLAN assignments. */
  ports?: readonly SwitchPortAssignment[];
  /** Whether unassigned switch ports default to idle/unpatched (`false`) or active (`true`). @default false */
  defaultConnected?: boolean;
  /** Render `#10-32` Torx mounting screws in rack ears. @default true */
  mounted?: boolean;
  /** Show 1-line monochrome port telemetry readout beneath the chassis. @default true */
  telemetry?: boolean;
  /** Optional custom anodized chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Optional deterministic SVG `<defs>` ID prefix. */
  idPrefix?: string;
  /** Fired when a switch port is clicked or pinned via keyboard. */
  onSelectPort?: (port: SwitchPortAssignment) => void;
}

interface PresetConfig {
  formFactor: HardwareFormFactor;
  u: RackUnitHeight;
  finned?: boolean;
  vendor: string;
  model: string;
  gap: number;
  paddingX: number;
  frontModules: readonly SwitchModuleSpec[];
  backModules: readonly SwitchModuleSpec[];
}

const SWITCH_PRESETS: Record<SwitchPreset, PresetConfig> = {
  '24x-rj45-4x-sfp+': {
    formFactor: 'rack-19in',
    u: 1,
    vendor: 'MARROW',
    model: 'SW-24G-4X',
    gap: 10,
    paddingX: 14,
    frontModules: [
      { kind: 'leds', width: 68 },
      { kind: 'console', media: 'console', count: 1, rows: 1 },
      { kind: 'ports', media: 'rj45', count: 12, rows: 2, startIndex: 1 },
      { kind: 'ports', media: 'rj45', count: 12, rows: 2, startIndex: 13 },
      {
        kind: 'ports',
        media: 'sfp+',
        count: 4,
        rows: 2,
        startIndex: 1,
        labelPrefix: 'S',
        align: 'right',
      },
    ],
    backModules: [
      { kind: 'vent', width: 460, fans: 4 },
      { kind: 'psu', watts: '550W', inlet: 'c14', align: 'right' },
      { kind: 'psu', watts: '550W', inlet: 'c14', align: 'right' },
    ],
  },
  '48x-rj45-4x-sfp28': {
    formFactor: 'rack-19in',
    u: 1,
    vendor: 'MARROW',
    model: 'TOR-48G-25G',
    gap: 6,
    paddingX: 8,
    frontModules: [
      { kind: 'leds', width: 54 },
      {
        kind: 'ports',
        media: 'rj45',
        count: 24,
        rows: 2,
        startIndex: 1,
        poe: 'at',
      },
      {
        kind: 'ports',
        media: 'rj45',
        count: 24,
        rows: 2,
        startIndex: 25,
        poe: 'at',
      },
      {
        kind: 'ports',
        media: 'sfp+',
        count: 4,
        rows: 2,
        startIndex: 49,
        align: 'right',
      },
    ],
    backModules: [
      { kind: 'vent', width: 520, fans: 4 },
      { kind: 'psu', watts: '750W', inlet: 'c14', align: 'right' },
      { kind: 'psu', watts: '750W', inlet: 'c14', align: 'right' },
    ],
  },
  '16x-poe-lcm-2x-sfp+': {
    formFactor: 'rack-19in',
    u: 1,
    vendor: 'MARROW',
    model: 'PRO-16-POE',
    gap: 12,
    paddingX: 16,
    frontModules: [
      {
        kind: 'lcm',
        width: 88,
        lcmMode: 'poe',
        primaryMetric: '400W',
        secondaryMetric: 'PoE++ · 16P',
      },
      {
        kind: 'ports',
        media: 'rj45',
        count: 16,
        rows: 1,
        startIndex: 1,
        poe: 'bt',
        align: 'right',
      },
      {
        kind: 'ports',
        media: 'sfp+',
        count: 2,
        rows: 1,
        startIndex: 1,
        labelPrefix: 'S',
        align: 'right',
      },
    ],
    backModules: [
      { kind: 'vent', width: 380, fans: 2 },
      { kind: 'psu', watts: '420W', inlet: 'c14', align: 'right' },
    ],
  },
  '16x-sfp+-spine': {
    formFactor: 'rack-19in',
    u: 1,
    vendor: 'MARROW',
    model: 'AGG-16X-25G',
    gap: 10,
    paddingX: 14,
    frontModules: [
      { kind: 'leds', width: 72 },
      { kind: 'console', media: 'usb-c', count: 1, rows: 1 },
      {
        kind: 'ports',
        media: 'sfp+',
        count: 8,
        rows: 1,
        startIndex: 1,
      },
      {
        kind: 'ports',
        media: 'sfp+',
        count: 8,
        rows: 1,
        startIndex: 9,
      },
      {
        kind: 'ports',
        media: 'qsfp28',
        count: 2,
        rows: 1,
        startIndex: 1,
        labelPrefix: 'Q',
        align: 'right',
      },
    ],
    backModules: [
      { kind: 'vent', width: 480, fans: 4 },
      { kind: 'psu', watts: '550W', inlet: 'c14', align: 'right' },
      { kind: 'psu', watts: '550W', inlet: 'c14', align: 'right' },
    ],
  },
  '32x-qsfp28-spine': {
    formFactor: 'rack-19in',
    u: 1,
    vendor: 'MARROW',
    model: 'SPINE-32Q',
    gap: 6,
    paddingX: 10,
    frontModules: [
      { kind: 'leds', width: 58 },
      { kind: 'console', media: 'console', count: 1, rows: 1 },
      {
        kind: 'ports',
        media: 'qsfp28',
        count: 16,
        rows: 2,
        startIndex: 1,
      },
      {
        kind: 'ports',
        media: 'qsfp28',
        count: 16,
        rows: 2,
        startIndex: 17,
      },
    ],
    backModules: [
      { kind: 'vent', width: 520, fans: 4 },
      { kind: 'psu', watts: '1100W', inlet: 'c14', align: 'right' },
      { kind: 'psu', watts: '1100W', inlet: 'c14', align: 'right' },
    ],
  },
  '10in-8x-rj45-2x-sfp+': {
    formFactor: 'rack-10in',
    u: 1,
    vendor: 'MARROW',
    model: 'MINI-8G-2X',
    gap: 8,
    paddingX: 12,
    frontModules: [
      { kind: 'leds', width: 58 },
      {
        kind: 'ports',
        media: 'rj45',
        count: 8,
        rows: 1,
        startIndex: 1,
        poe: 'at',
      },
      {
        kind: 'ports',
        media: 'sfp+',
        count: 2,
        rows: 1,
        startIndex: 1,
        labelPrefix: 'S',
        align: 'right',
      },
    ],
    backModules: [
      { kind: 'vent', width: 220, fans: 2 },
      { kind: 'psu', width: 176, watts: '150W', inlet: 'c14', align: 'right' },
    ],
  },
  'desktop-8x-poe': {
    formFactor: 'desktop',
    u: 1,
    finned: true,
    vendor: 'MARROW',
    model: 'DESK-8P',
    gap: 8,
    paddingX: 12,
    frontModules: [
      { kind: 'leds', width: 62 },
      {
        kind: 'ports',
        media: 'rj45',
        count: 8,
        rows: 1,
        startIndex: 1,
        poe: 'at',
      },
      {
        kind: 'ports',
        media: 'sfp+',
        count: 2,
        rows: 1,
        startIndex: 1,
        labelPrefix: 'S',
        align: 'right',
      },
    ],
    backModules: [
      { kind: 'vent', width: 250, fans: 0 },
      {
        kind: 'psu',
        width: 176,
        watts: '120W',
        inlet: 'dc-terminal',
        align: 'right',
      },
    ],
  },
  'din-rail-6x-industrial': {
    formFactor: 'din-rail',
    u: 1,
    vendor: 'MARROW',
    model: 'IND-6P-DIN',
    gap: 10,
    paddingX: 12,
    frontModules: [
      {
        kind: 'ports',
        media: 'sfp+',
        count: 2,
        rows: 1,
        startIndex: 1,
        labelPrefix: 'S',
      },
      {
        kind: 'ports',
        media: 'rj45',
        count: 4,
        rows: 2,
        startIndex: 1,
        poe: 'at',
      },
      {
        kind: 'leds',
        width: 120,
        leds: [
          { label: 'PWR1', state: 'ok' },
          { label: 'PWR2', state: 'ok' },
          { label: 'RING', state: 'active' },
        ],
      },
    ],
    backModules: [],
  },
};

const PORT_COMPONENT_BY_MEDIA: Record<
  CanonicalPortMedia,
  typeof Rj45Port
> = {
  rj45: Rj45Port,
  'sfp+': SfpPort,
  qsfp28: QsfpPort,
  pon: PonPort,
  console: ConsolePort,
  'usb-c': UsbCPort,
  serial: SerialPort,
  power: PowerPort,
  wireless: WirelessPort,
  virtual: VirtualPort,
};

function formatPoeBadge(poe?: SwitchPortAssignment['poe']): string | undefined {
  if (!poe) return undefined;
  return poe === 'bt' ? 'PoE++' : poe === 'at' ? 'PoE+' : 'PoE';
}

function resolveSwitchModulesAndMeta(props: {
  preset?: SwitchPreset;
  formFactor?: HardwareFormFactor;
  u?: RackUnitHeight;
  face?: HardwareFace;
  vendor?: string;
  model?: string;
  modules?: readonly SwitchModuleSpec[];
  netboxDeviceType?: NetBoxDeviceTypeInput;
}) {
  const presetCfg = SWITCH_PRESETS[props.preset ?? '24x-rj45-4x-sfp+'];
  const face = props.face ?? 'front';

  if (props.netboxDeviceType) {
    const nb = fromNetBoxDeviceType(props.netboxDeviceType);
    const frontMods: SwitchModuleSpec[] = [
      { kind: 'leds', width: 64 },
      ...nb.modules
        .filter((m) => m.kind !== 'psu')
        .map((m) => ({
          id: m.id,
          kind: m.kind === 'console' ? ('console' as const) : ('ports' as const),
          media: m.media,
          count: m.count,
          rows: m.rows,
          poe: m.poe,
        })),
    ];
    const backMods: SwitchModuleSpec[] = [
      { kind: 'vent', width: 440, fans: 4 },
      ...Array.from(
        {
          length: Math.max(
            1,
            nb.modules.find((m) => m.kind === 'psu')?.count ?? 2,
          ),
        },
        () => ({
          kind: 'psu' as const,
          watts: '550W',
          inlet: 'c14' as const,
          align: 'right' as const,
        }),
      ),
    ];
    return {
      formFactor: props.formFactor ?? 'rack-19in',
      u: props.u ?? nb.u,
      finned: false,
      vendor: props.vendor ?? nb.vendor ?? 'NETBOX',
      model: props.model ?? nb.model,
      gap: 8,
      paddingX: 10,
      activeModules: props.modules ?? (face === 'back' ? backMods : frontMods),
      netboxPorts: nb.ports,
    };
  }

  return {
    formFactor: props.formFactor ?? presetCfg.formFactor,
    u: props.u ?? presetCfg.u,
    finned: presetCfg.finned ?? false,
    vendor: props.vendor ?? presetCfg.vendor,
    model: props.model ?? presetCfg.model,
    gap: presetCfg.gap,
    paddingX: presetCfg.paddingX,
    activeModules:
      props.modules ??
      (face === 'back' ? presetCfg.backModules : presetCfg.frontModules),
    netboxPorts: undefined,
  };
}

/**
 * Compute deterministic chassis-space `(x, y)` bore center coordinates (`PortAnchorMap`)
 * for every port on a `<SwitchUnit />` so Layer 4 `<RackElevation />` patch cords snap cleanly.
 */
export function resolveSwitchPortAnchors(
  props: Pick<
    SwitchUnitProps,
    | 'preset'
    | 'formFactor'
    | 'span'
    | 'u'
    | 'face'
    | 'modules'
    | 'netboxDeviceType'
  > = {},
): PortAnchorMap {
  const face = props.face ?? 'front';
  const resolved = resolveSwitchModulesAndMeta(props);
  const env = resolveChassisEnvelope({
    formFactor: resolved.formFactor,
    span: props.span ?? 'full',
    u: resolved.u,
    finned: resolved.finned,
  });

  let leftCursor = env.bodyX + resolved.paddingX;
  let rightCursor = env.bodyX + env.bodyW - resolved.paddingX;
  let globalPortSeq = 1;
  const anchors: PortAnchorMap = {};

  for (const mod of resolved.activeModules) {
    if (mod.kind === 'ports' || mod.kind === 'console') {
      const media = normalizeNetBoxMedia(
        mod.media ?? (mod.kind === 'console' ? 'console' : 'rj45'),
      );
      const Comp = PORT_COMPONENT_BY_MEDIA[media];
      const count = Math.max(1, mod.count ?? 1);
      const rows = mod.rows ?? 1;
      const startIdx = mod.startIndex ?? globalPortSeq;
      const items = Array.from({ length: count }, (_, i) => {
        const label = mod.labelPrefix
          ? `${mod.labelPrefix}${startIdx + i}`
          : String(startIdx + i);
        return <Comp key={i} label={label} />;
      });
      const bankLayout = computePortBankLayout({
        items,
        rows,
        numbering: mod.numbering ?? 'odd-even-vertical',
        density: '1u-compact',
        framed: false,
      });

      let slotX: number;
      if (mod.align === 'right') {
        rightCursor -= bankLayout.viewW;
        slotX = rightCursor;
        rightCursor -= resolved.gap;
      } else {
        slotX = leftCursor;
        leftCursor += bankLayout.viewW + resolved.gap;
      }
      const slotY =
        env.bodyY + Math.max(0, (env.bezelHeight - bankLayout.viewH) / 2);

      for (const [id, anchor] of Object.entries(bankLayout.anchors)) {
        anchors[id] = {
          ...anchor,
          index: globalPortSeq++,
          x: slotX + anchor.x,
          y: slotY + anchor.y,
          face,
        };
      }
    } else {
      const bayW =
        mod.width ??
        (mod.kind === 'lcm'
          ? 84
          : mod.kind === 'psu'
            ? 184
            : mod.kind === 'vent'
              ? 160
              : 68);
      if (mod.align === 'right') {
        rightCursor -= bayW + resolved.gap;
      } else {
        leftCursor += bayW + resolved.gap;
      }
    }
  }

  return anchors;
}

/**
 * Universal Network `<SwitchUnit />` — Layer 3 hardware unit composed strictly from
 * `<ChassisFrame />` + interior SVG `<g>` bays (`StatusLedCluster`, `LcmScreenBay`,
 * `PortBank`, `VentGrilleBay`, `PsuModuleBay`) with zero hand-rolled chassis rectangles.
 */
export function SwitchUnit({
  preset = '24x-rj45-4x-sfp+',
  formFactor,
  span = 'full',
  u,
  face = 'front',
  vendor,
  model,
  modules,
  netboxDeviceType,
  ports = [],
  defaultConnected = false,
  mounted = true,
  telemetry = true,
  idPrefix,
  onSelectPort,
  children,
  className,
  ...divProps
}: SwitchUnitProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const effFace = rackSlot ? rackSlot.activeFace : face;

  const resolved = useMemo(
    () =>
      resolveSwitchModulesAndMeta({
        preset,
        formFactor,
        u,
        face: effFace,
        vendor,
        model,
        modules,
        netboxDeviceType,
      }),
    [preset, formFactor, u, effFace, vendor, model, modules, netboxDeviceType],
  );

  // Index user port telemetry by both numeric index and string label (`1`, `"1"`, `"S1"`, `"Q1"`)
  const portLookup = useMemo(() => {
    const map = new Map<string, SwitchPortAssignment>();
    if (resolved.netboxPorts) {
      for (const np of resolved.netboxPorts) {
        const base: SwitchPortAssignment = {
          port: np.port,
          name: np.name,
          poe: np.poe,
          reserved: np.reserved,
        };
        map.set(String(np.port), base);
        map.set(np.name, base);
      }
    }
    for (const p of ports) {
      map.set(String(p.port), { ...map.get(String(p.port)), ...p });
      if (p.name) map.set(p.name, { ...map.get(p.name), ...p });
    }
    return map;
  }, [ports, resolved.netboxPorts]);

  interface RenderedPortMeta {
    key: string;
    label: string;
    mediaLabel: string;
    assignment: SwitchPortAssignment;
  }

  const { bayElements, flatPorts } = useMemo(() => {
    const elements: React.ReactNode[] = [];
    const portRecords: RenderedPortMeta[] = [];
    let seqIndex = 1;
    let psuCounter = 1;

    resolved.activeModules.forEach((mod, modIdx) => {
      const modKey = mod.id ?? `${mod.kind}-${modIdx}`;

      if (mod.kind === 'leds') {
        elements.push(
          <StatusLedCluster
            key={modKey}
            vendorLabel={resolved.vendor}
            modelLabel={resolved.model}
            width={mod.width ?? 68}
            leds={mod.leds}
            align={mod.align}
          />,
        );
        return;
      }

      if (mod.kind === 'lcm') {
        elements.push(
          <LcmScreenBay
            key={modKey}
            width={mod.width ?? 88}
            mode={mod.lcmMode ?? 'poe'}
            primaryMetric={mod.primaryMetric}
            secondaryMetric={mod.secondaryMetric}
            align={mod.align}
          />,
        );
        return;
      }

      if (mod.kind === 'vent') {
        elements.push(
          <VentGrilleBay
            key={modKey}
            width={mod.width ?? 240}
            fans={mod.fans ?? 2}
            align={mod.align}
          />,
        );
        return;
      }

      if (mod.kind === 'psu') {
        const idx = psuCounter++;
        elements.push(
          <PsuModuleBay
            key={modKey}
            index={idx}
            width={mod.width ?? 184}
            watts={mod.watts ?? '550W'}
            inlet={mod.inlet ?? 'c14'}
            align={mod.align}
          />,
        );
        return;
      }

      // 'ports' or 'console'
      const media = normalizeNetBoxMedia(
        mod.media ?? (mod.kind === 'console' ? 'console' : 'rj45'),
      );
      const PortComp = PORT_COMPONENT_BY_MEDIA[media];
      const count = Math.max(1, mod.count ?? 1);
      const rows = mod.rows ?? 1;
      const startIdx = mod.startIndex ?? seqIndex;

      const portChildren = Array.from({ length: count }, (_, i) => {
        const globalNum = seqIndex++;
        const localNum = startIdx + i;
        const label =
          mod.kind === 'console' && count === 1
            ? 'CON'
            : mod.labelPrefix
              ? `${mod.labelPrefix}${localNum}`
              : String(localNum);

        const assigned =
          portLookup.get(label) ??
          portLookup.get(String(localNum)) ??
          portLookup.get(String(globalNum));

        const hasExplicitData = Boolean(
          assigned &&
            (assigned.peer ||
              assigned.vlan !== undefined ||
              assigned.color ||
              assigned.vlans?.length ||
              assigned.mode ||
              assigned.poe !== undefined ||
              assigned.connected !== undefined),
        );

        const connected =
          assigned?.connected ??
          (hasExplicitData
            ? true
            : mod.kind === 'console'
              ? false
              : defaultConnected);

        const effPoe = assigned?.poe ?? (connected ? mod.poe : undefined);

        const fullAssignment: SwitchPortAssignment = {
          port: assigned?.port ?? label,
          name: assigned?.name,
          peer: assigned?.peer,
          peerPort: assigned?.peerPort,
          mode: assigned?.mode,
          vlan: assigned?.vlan,
          color: assigned?.color,
          vlans: assigned?.vlans,
          status: assigned?.status ?? 'up',
          speed:
            assigned?.speed ??
            (media === 'qsfp28'
              ? '100G'
              : media === 'sfp+'
                ? '10G'
                : '1G'),
          poe: effPoe,
          transceiver: assigned?.transceiver,
          connected,
          reserved: assigned?.reserved,
        };

        const recordKey = `${modKey}-${label}`;
        portRecords.push({
          key: recordKey,
          label,
          mediaLabel: PortComp.portSpec.mediaLabel,
          assignment: fullAssignment,
        });

        return (
          <PortComp
            key={recordKey}
            label={label}
            status={fullAssignment.status}
            mode={fullAssignment.mode}
            color={fullAssignment.color}
            vlans={fullAssignment.vlans}
            poe={fullAssignment.poe}
            peer={fullAssignment.peer}
            peerPort={fullAssignment.peerPort}
            speed={fullAssignment.speed}
            connected={connected}
            reserved={fullAssignment.reserved}
            onMouseEnter={() => setHoveredKey(recordKey)}
            onFocus={() => setHoveredKey(recordKey)}
            onClick={() => {
              setPinnedKey((prev) => (prev === recordKey ? null : recordKey));
              onSelectPort?.(fullAssignment);
            }}
          />
        );
      });

      elements.push(
        <PortBank
          key={modKey}
          rows={rows}
          numbering={mod.numbering ?? 'odd-even-vertical'}
          density="1u-compact"
          align={mod.align}
        >
          {portChildren}
        </PortBank>,
      );
    });

    return { bayElements: elements, flatPorts: portRecords };
  }, [resolved, portLookup, defaultConnected, onSelectPort]);

  const firstActiveKey = useMemo(
    () =>
      (
        flatPorts.find((p) => p.assignment.connected) ?? flatPorts[0]
      )?.key ?? null,
    [flatPorts],
  );

  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);

  const activeKey = hoveredKey ?? pinnedKey ?? firstActiveKey;
  const focusedPort = useMemo(
    () => flatPorts.find((p) => p.key === activeKey) ?? null,
    [flatPorts, activeKey],
  );

  const activePortCount = useMemo(
    () => flatPorts.filter((p) => p.assignment.connected).length,
    [flatPorts],
  );

  const telemetryBar =
    telemetry && !rackSlot && effFace === 'front' && focusedPort ? (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 text-xs text-card-foreground">
        <div className="flex items-center gap-2 min-w-0">
          {pinnedKey === focusedPort.key && (
            <PushPinSimpleIcon
              weight="fill"
              className="size-3 shrink-0 text-foreground"
            />
          )}
          <span className="font-mono font-semibold tabular-nums text-foreground">
            Port {focusedPort.label}
          </span>
          {focusedPort.assignment.name && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {focusedPort.assignment.name}
            </span>
          )}
          <span className="rounded-lg bg-muted px-1.5 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
            {[
              focusedPort.assignment.speed,
              focusedPort.assignment.transceiver ?? focusedPort.mediaLabel,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>

          {focusedPort.assignment.peer ? (
            <span className="inline-flex items-center gap-1.5 truncate text-foreground">
              <ArrowRightIcon className="size-3 shrink-0 text-muted-foreground" />
              <span className="font-medium truncate">
                {focusedPort.assignment.peer}
              </span>
              {focusedPort.assignment.peerPort && (
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  :{focusedPort.assignment.peerPort}
                </span>
              )}
            </span>
          ) : (
            <span className="text-muted-foreground">
              {focusedPort.assignment.connected ? 'Link up' : 'Unpatched'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
          {formatPoeBadge(focusedPort.assignment.poe) && (
            <span className="inline-flex items-center gap-1 text-[#b45309] dark:text-[#f2af54]">
              <LightningIcon weight="fill" className="size-3" />
              {formatPoeBadge(focusedPort.assignment.poe)}
            </span>
          )}
          {focusedPort.assignment.vlan !== undefined && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-1.5 py-0.5 text-foreground">
              <span
                className="size-1.5 rounded-full"
                style={{
                  backgroundColor:
                    focusedPort.assignment.color ?? '#58a9e9',
                }}
              />
              VLAN {focusedPort.assignment.vlan}
            </span>
          )}
          <span>
            {activePortCount}/{flatPorts.length} up
          </span>
        </div>
      </div>
    ) : null;

  return (
    <ChassisFrame
      {...divProps}
      onMouseLeave={() => setHoveredKey(null)}
      formFactor={resolved.formFactor}
      span={span}
      u={resolved.u}
      face={effFace}
      finned={resolved.finned}
      mounted={mounted}
      modelLabel={resolved.model}
      gap={resolved.gap}
      paddingX={resolved.paddingX}
      telemetryBar={telemetryBar}
      idPrefix={idPrefix}
      className={cn(className)}
    >
      {children ?? bayElements}
    </ChassisFrame>
  );
}
