'use client';

import React from 'react';
import { cn, type DeviceStatus, type LinkMode } from '../lib/utils.js';

/**
 * Audited Mechanical Coordinate System (`~2.321 u/mm` horizontal, linear `96u` per EIA-310 U).
 * Guarantees zero vertical drift across 1U..4U stacked devices and exact binary-half 10" vs 19" widths.
 */
export const CAD = {
  /** Linear rack rail slot height per U (`1U=96`, `2U=192`, `3U=288`, `4U=384`). */
  uPitch: 96,
  /** Top and bottom bezel reveal (`bezelHeight = 96 * u - 4` -> `1U=92`, `2U=188`, `4U=380`). */
  bezelInsetY: 2,
  /** Folded EIA-310 mounting ear width (`48u` left + `48u` right). */
  earWidth: 48,
  /** Asymmetric EIA-310-E 3-hole vertical rail cadence (`0.5" - 0.625" - 0.625"` -> `28u / 34u / 34u`). */
  earHoleOffsetsY: [14, 48, 82] as const,
  /** Center joiner bracket width when mounting twin half-rack appliances in one `19"` slot (`2*504 + 16 = 1024`). */
  halfRackJoinerWidth: 16,
  /** Standard chassis body widths (excluding rack ears). */
  bodyWidth: {
    'rack-19in': 1024,
    'rack-19in-half': 504,
    'rack-10in': 512,
    'desktop-compact': 384,
    'desktop-standard': 512,
    'desktop-wide': 680,
    'din-rail-slim': 168,
    'din-rail-standard': 224,
    'din-rail-wide': 280,
    'modular-slot': 480,
  },
  /** Portrait DIN-rail industrial enclosure height (`336u`) & rear IEC 60715 TS35x7.5mm channel (`82u`). */
  dinRailHeight: 336,
  dinTs35ChannelHeight: 82,
  /** High-density `1U` dual-row (`2xN`) horizontal port pitch budget (fits 48x RJ45 + 4x SFP28 in 1024u). */
  compactPitchX: {
    rj45: 34,
    sfp: 36,
    'sfp+': 36,
    sfp28: 36,
    qsfp: 52,
    qsfp28: 52,
    pon: 34,
    console: 34,
    'usb-c': 30,
    serial: 42,
    power: 36,
    wireless: 34,
    virtual: 34,
  } as Record<string, number>,
  /** Compact `1U` dual-row port cell height (`2 * 36 + 4 = 76u <= 92u` 1U bezel). */
  compactRowHeight: 36,
  compactMidRib: 4,
} as const;

export type HardwareFormFactor =
  | 'rack-19in'
  | 'rack-10in'
  | 'desktop'
  | 'din-rail'
  | 'modular-slot';

export type RackUnitHeight = 1 | 2 | 3 | 4;
export type HardwareFace = 'front' | 'back';
export type PortNumberingOrder = 'odd-even-vertical' | 'row-major' | 'bottom-up';

export const SIGNAL_HEX: Record<DeviceStatus, string> = {
  up: '#4cbc64',
  degraded: '#f2af54',
  down: '#fc7145',
  planned: '#737373',
  unknown: '#737373',
};

/** Restrained anodized hardware border stroke (eliminates chalky bright-silver outlines). */
export const HW_STROKE =
  'var(--hw-border, color-mix(in srgb, var(--foreground) 10%, var(--border)))';

/** Subtle secondary hardware seam / pocket divider stroke. */
export const HW_STROKE_SUBTLE =
  'var(--hw-border-subtle, color-mix(in srgb, var(--foreground) 6%, var(--border)))';

/** Subtle 1px top anodized bevel highlight stroke. */
export const HW_BEVEL = 'var(--hw-bevel, rgba(255, 255, 255, 0.07))';

/**
 * Scope custom hardware surface CSS variables (`--hw-surface`, `--hw-metal`, `--hw-recess`, `--hw-border`)
 * onto a component root when `surfaceColor` is provided so nested SVG ports & bays inherit the finish.
 */
export function getHardwareCssVars(
  surfaceColor?: string,
  extraStyle?: React.CSSProperties,
): React.CSSProperties | undefined {
  if (!surfaceColor) return extraStyle;
  return {
    '--hw-surface': surfaceColor,
    '--hw-metal': `color-mix(in srgb, ${surfaceColor} 88%, var(--muted) 12%)`,
    '--hw-recess': `color-mix(in srgb, ${surfaceColor} 85%, #000000 15%)`,
    '--hw-border': `color-mix(in srgb, ${surfaceColor} 78%, var(--foreground) 14%)`,
    ...extraStyle,
  } as React.CSSProperties;
}

/**
 * Compute matching matte anodized panel `linear-gradient` + `1px` top bevel highlight
 * for HTML hardware enclosures (`<DeviceNode />`), keeping 1:1 visual parity with SVG `#${uid}-chassis`.
 */
export function getAnodizedSurfaceStyle(
  surfaceColor?: string,
  extraStyle?: React.CSSProperties,
): React.CSSProperties {
  const base =
    surfaceColor ??
    'var(--hw-surface, color-mix(in srgb, var(--card) 86%, var(--muted) 14%))';
  const top = `color-mix(in srgb, ${base} 96%, #ffffff 4%)`;
  const mid = `color-mix(in srgb, ${base} 98.5%, #000000 1.5%)`;
  const bot = surfaceColor
    ? `color-mix(in srgb, ${surfaceColor} 90%, #000000 10%)`
    : 'color-mix(in srgb, color-mix(in srgb, var(--hw-surface, var(--card)) 78%, var(--background) 22%) 95.5%, #000000 4.5%)';
  const borderColor = surfaceColor
    ? `color-mix(in srgb, ${surfaceColor} 78%, var(--foreground) 14%)`
    : HW_STROKE;

  return {
    ...getHardwareCssVars(surfaceColor),
    backgroundImage: `linear-gradient(180deg, ${top} 0%, ${mid} 52%, ${bot} 100%)`,
    borderColor,
    boxShadow:
      'inset 0 1px 0 0 var(--hw-bevel, rgba(255, 255, 255, 0.07)), inset 0 -1px 0 0 rgba(0, 0, 0, 0.2)',
    ...extraStyle,
  };
}

/** Deterministic chassis-space bore center coordinate for Layer 4 patch-cord routing. */
export interface PortAnchor {
  id: string;
  index?: number;
  x: number;
  y: number;
  media: string;
  face: HardwareFace;
}

export type PortAnchorMap = Record<string, PortAnchor>;

/**
 * Context provided by `<RackElevation />` so any rack unit (`<ChassisFrame />`,
 * `<SwitchUnit />`, `<PatchPanel />`, `<FirewallUnit />`, `<ServerUnit />`, etc.)
 * mounts directly as a pure SVG `<g>` at exact U-rail coordinates with zero inner `<div>` or nested `<svg>`.
 */
export interface RackCabinetSlotContextValue {
  uid: string;
  x: number;
  y: number;
  uHeight: RackUnitHeight;
  activeFace: HardwareFace;
  mountFace: 'front' | 'back' | 'both';
  slot: 'full' | 'left' | 'right';
}

export const RackCabinetSlotContext =
  React.createContext<RackCabinetSlotContextValue | null>(null);

/**
 * Strips colons (`:r1:`) and unsafe XML/CSS characters from `React.useId()` so
 * `url(#...)` SVG `<linearGradient>` and `<pattern>` refs work in Safari,
 * serialized standalone SVGs, and Marrow's `:5200` headless SSR compiler.
 */
export function sanitizeSvgId(rawId: string, idPrefix?: string): string {
  const source = idPrefix && idPrefix.trim().length > 0 ? idPrefix : rawId;
  const cleaned = source.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.length > 0 ? `mw-${cleaned}` : 'mw-svg';
}

/**
 * Recursively flatten React children, unwrapping `<React.Fragment>` (`<>...</>`)
 * so `<ChassisFrame />`, `<PortBank />`, and `<RackElevation />` measure and
 * auto-flow every interior bay/slot instead of collapsing fragments at `x = 0`.
 */
export function flattenElementChildren<P = Record<string, unknown>>(
  children: React.ReactNode,
): Array<React.ReactElement<P>> {
  const out: Array<React.ReactElement<P>> = [];
  const walk = (nodes: React.ReactNode, prefix = '') => {
    for (const child of React.Children.toArray(nodes)) {
      if (!React.isValidElement(child)) continue;
      const scopedKey = prefix ? `${prefix}/${String(child.key)}` : String(child.key);
      if (child.type === React.Fragment) {
        const fragProps = child.props as { children?: React.ReactNode };
        walk(fragProps.children, scopedKey);
      } else {
        const cloned = prefix
          ? React.cloneElement(
              child as React.ReactElement<Record<string, unknown>>,
              { key: scopedKey },
            )
          : child;
        out.push(cloned as React.ReactElement<P>);
      }
    }
  };
  walk(children);
  return out;
}

/** Compute linear rack slot height (`96 * u`) and usable faceplate bezel height (`96 * u - 4`). */
export function getRackVerticalMetrics(u: RackUnitHeight = 1) {
  const slotHeight = CAD.uPitch * u;
  const bezelY = CAD.bezelInsetY;
  const bezelHeight = slotHeight - CAD.bezelInsetY * 2;
  return { slotHeight, bezelY, bezelHeight };
}

/**
 * Compute all EIA-310-E asymmetric 3-hole Y positions (`[14, 48, 82]` per `96u`)
 * across `u` rack units, flagging which holes receive `#10-32` / M6 mounting screws.
 */
export function getEia310EarHoles(u: RackUnitHeight = 1): Array<{
  y: number;
  screw: boolean;
}> {
  const out: Array<{ y: number; screw: boolean }> = [];
  for (let unit = 0; unit < u; unit++) {
    const base = unit * CAD.uPitch;
    const isTopUnit = unit === 0;
    const isBottomUnit = unit === u - 1;
    out.push(
      { y: base + CAD.earHoleOffsetsY[0], screw: isTopUnit || u >= 2 },
      { y: base + CAD.earHoleOffsetsY[1], screw: false },
      { y: base + CAD.earHoleOffsetsY[2], screw: isBottomUnit || u >= 2 },
    );
  }
  return out;
}

/**
 * Shared SVG `<defs>` gradients and `<pattern>` meshes for stealth matte anodized chassis steel,
 * dark gunmetal EMI shields, recessed bores, gold spring contacts, zirconia ferrules,
 * OLED glass, and zero-bloat perforated airflow grilles.
 */
export function HardwareCadDefs({
  uid,
  surfaceColor,
  className,
}: {
  uid: string;
  /** Optional custom chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  className?: string;
}) {
  const chassisBase =
    surfaceColor ??
    'var(--hw-surface, color-mix(in srgb, var(--card) 86%, var(--muted) 14%))';
  const chassisBottom = surfaceColor
    ? `color-mix(in srgb, ${surfaceColor} 90%, #000000 10%)`
    : 'color-mix(in srgb, color-mix(in srgb, var(--hw-surface, var(--card)) 78%, var(--background) 22%) 95.5%, #000000 4.5%)';

  const metalBase = surfaceColor
    ? `color-mix(in srgb, ${surfaceColor} 88%, var(--muted) 12%)`
    : 'var(--hw-metal, color-mix(in srgb, var(--card) 48%, var(--muted) 52%))';
  const metalBottom = surfaceColor
    ? `color-mix(in srgb, ${metalBase} 90%, #000000 10%)`
    : 'color-mix(in srgb, color-mix(in srgb, var(--hw-metal, var(--muted)) 62%, var(--background) 38%) 95%, #000000 5%)';

  const recessBase = surfaceColor
    ? `color-mix(in srgb, ${surfaceColor} 85%, #000000 15%)`
    : 'var(--hw-recess, color-mix(in srgb, color-mix(in srgb, var(--background) 65%, var(--muted) 35%) 96%, #000000 4%))';

  return (
    <defs className={cn(className)}>
      {/* Matte anodized outer chassis faceplate gradient (monotonic top-down falloff, zero silver fog) */}
      <linearGradient id={`${uid}-chassis`} x1="0" y1="0" x2="0" y2="1">
        <stop
          offset="0%"
          stopColor={`color-mix(in srgb, ${chassisBase} 96%, #ffffff 4%)`}
        />
        <stop
          offset="52%"
          stopColor={`color-mix(in srgb, ${chassisBase} 98.5%, #000000 1.5%)`}
        />
        <stop offset="100%" stopColor={chassisBottom} />
      </linearGradient>

      {/* Recessed bay / rear pocket deeper anodized well */}
      <linearGradient id={`${uid}-recess`} x1="0" y1="0" x2="0" y2="1">
        <stop
          offset="0%"
          stopColor={`color-mix(in srgb, ${recessBase} 96%, #000000 4%)`}
        />
        <stop offset="100%" stopColor={recessBase} />
      </linearGradient>

      {/* Stealth gunmetal / machined graphite EMI shield & rack ear gradient (zero pale silver) */}
      <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
        <stop
          offset="0%"
          stopColor={`color-mix(in srgb, ${metalBase} 95.5%, #ffffff 4.5%)`}
        />
        <stop
          offset="52%"
          stopColor={`color-mix(in srgb, ${metalBase} 98%, #000000 2%)`}
        />
        <stop offset="100%" stopColor={metalBottom} />
      </linearGradient>

      {/* Deep recessed socket bore shadow gradient */}
      <linearGradient id={`${uid}-bore`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#050506" />
        <stop offset="45%" stopColor="#0d0d10" />
        <stop offset="100%" stopColor="#16161a" />
      </linearGradient>

      {/* Inner cavity perspective side/floor wall */}
      <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#121216" />
        <stop offset="100%" stopColor="#202026" />
      </linearGradient>

      {/* 8P8C / DB9 / IEC gold-over-nickel spring contact gradient */}
      <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="42%" stopColor="#f2af54" />
        <stop offset="100%" stopColor="#92400e" />
      </linearGradient>

      {/* Zirconia white ceramic optical ferrule gradient */}
      <linearGradient id={`${uid}-ceramic`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f4f4f5" />
        <stop offset="65%" stopColor="#d4d4d8" />
        <stop offset="100%" stopColor="#a1a1aa" />
      </linearGradient>

      {/* Flush OLED / LCM telemetry glass bezel gradient */}
      <linearGradient id={`${uid}-oled`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#060709" />
        <stop offset="55%" stopColor="#0b0e12" />
        <stop offset="100%" stopColor="#101419" />
      </linearGradient>

      {/* Perforated hexagonal/staggered airflow grille mesh (1 <rect> = zero DOM bloat) */}
      <pattern
        id={`${uid}-vent`}
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <rect
          width="8"
          height="8"
          fill={`color-mix(in srgb, ${metalBase} 88%, #000000 12%)`}
        />
        <circle cx="2.2" cy="2.2" r="1.35" fill="#09090b" />
        <circle cx="6.2" cy="6.2" r="1.35" fill="#09090b" />
      </pattern>

      {/* Vertical extruded aluminum heatsink fin pattern */}
      <pattern
        id={`${uid}-fins`}
        width="10"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <rect width="10" height="8" fill="#0d0d10" />
        <rect
          x="1.5"
          y="0"
          width="4.5"
          height="8"
          rx="0.8"
          fill={`url(#${uid}-metal)`}
        />
      </pattern>
    </defs>
  );
}

/** Folded steel EIA-310 rack mounting ear with asymmetric `[14, 48, 82]` hole cadence per `96u` U. */
export function EiaRackEarSvg({
  uid,
  x,
  u = 1,
  mounted = true,
}: {
  uid: string;
  x: number;
  u?: RackUnitHeight;
  mounted?: boolean;
}) {
  const { slotHeight, bezelY, bezelHeight } = getRackVerticalMetrics(u);
  const holes = getEia310EarHoles(u);
  const cx = x + CAD.earWidth / 2;

  return (
    <g data-rack-ear="" data-u-height={u} data-slot-height={slotHeight}>
      <rect
        x={x}
        y={bezelY}
        width={CAD.earWidth}
        height={bezelHeight}
        rx="3.5"
        fill={`url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1.25"
      />
      <line
        x1={x + 2.5}
        y1={bezelY + 1.4}
        x2={x + CAD.earWidth - 2.5}
        y2={bezelY + 1.4}
        stroke={HW_BEVEL}
        strokeWidth="1"
      />
      {holes.map((hole, idx) => (
        <g key={idx}>
          {/* EIA-310 #10-32 / M6 oval cage-nut slot punched through to rack rail */}
          <rect
            x={cx - 9.5}
            y={hole.y - 4.4}
            width="19"
            height="8.8"
            rx="4.4"
            fill="var(--background)"
            stroke="#09090b"
            strokeOpacity="0.72"
            strokeWidth="1"
          />
          {mounted && hole.screw && (
            <g>
              <circle
                cx={cx}
                cy={hole.y}
                r="5.8"
                fill="#1f1f25"
                stroke="#09090b"
                strokeWidth="0.9"
              />
              <circle
                cx={cx}
                cy={hole.y}
                r="3.4"
                fill="#2e2e36"
                stroke="#111115"
                strokeWidth="0.65"
              />
              <path
                d={`M${cx - 1.7} ${hole.y}H${cx + 1.7}M${cx} ${hole.y - 1.7}V${hole.y + 1.7}`}
                stroke="#09090b"
                strokeWidth="1.05"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      ))}
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/* NetBox `devicetype-library` Compatibility Bridge                           */
/* -------------------------------------------------------------------------- */

export type CanonicalPortMedia =
  | 'rj45'
  | 'sfp+'
  | 'qsfp28'
  | 'pon'
  | 'console'
  | 'usb-c'
  | 'serial'
  | 'power'
  | 'wireless'
  | 'virtual';

const NETBOX_MEDIA_MAP: Record<string, CanonicalPortMedia> = {
  rj45: 'rj45',
  '100base-tx': 'rj45',
  '1000base-t': 'rj45',
  '2.5gbase-t': 'rj45',
  '5gbase-t': 'rj45',
  '10gbase-t': 'rj45',
  sfp: 'sfp+',
  'sfp+': 'sfp+',
  sfp28: 'sfp+',
  '1000base-x-sfp': 'sfp+',
  '10gbase-x-sfpp': 'sfp+',
  '25gbase-x-sfp28': 'sfp+',
  qsfp: 'qsfp28',
  'qsfp+': 'qsfp28',
  qsfp28: 'qsfp28',
  qsfp56: 'qsfp28',
  'qsfp-dd': 'qsfp28',
  '40gbase-x-qsfpp': 'qsfp28',
  '100gbase-x-qsfp28': 'qsfp28',
  '200gbase-x-qsfp56': 'qsfp28',
  '400gbase-x-qsfpdd': 'qsfp28',
  pon: 'pon',
  gpon: 'pon',
  'xg-pon': 'pon',
  'xgs-pon': 'pon',
  '25gs-pon': 'pon',
  console: 'console',
  'rj45-console': 'console',
  'rj-45': 'console',
  'usb-c': 'usb-c',
  'usb-type-c': 'usb-c',
  serial: 'serial',
  'de-9': 'serial',
  'db-9': 'serial',
  power: 'power',
  c14: 'power',
  c13: 'power',
  'iec-60320-c14': 'power',
  'iec-60320-c13': 'power',
  'iec-60320-c16': 'power',
  'iec-60320-c20': 'power',
  wireless: 'wireless',
  'ieee802.11ax': 'wireless',
  'ieee802.11be': 'wireless',
  lte: 'wireless',
  '5g': 'wireless',
  virtual: 'virtual',
  bridge: 'virtual',
  lag: 'virtual',
};

/** Normalize any Marrow or NetBox `devicetype-library` interface/port slug into a canonical `@marrow/ui` port media type. */
export function normalizeNetBoxMedia(slug: string): CanonicalPortMedia {
  const key = slug.trim().toLowerCase();
  return NETBOX_MEDIA_MAP[key] ?? 'rj45';
}

export interface NetBoxDeviceTypeInput {
  manufacturer?: string;
  model: string;
  u_height?: number;
  interfaces?: ReadonlyArray<{
    name: string;
    type: string;
    poe_mode?: 'pd' | 'pse' | string;
    poe_type?: string;
    mgmt_only?: boolean;
  }>;
  'console-ports'?: ReadonlyArray<{ name: string; type?: string }>;
  console_ports?: ReadonlyArray<{ name: string; type?: string }>;
  'power-ports'?: ReadonlyArray<{ name: string; type?: string }>;
  power_ports?: ReadonlyArray<{ name: string; type?: string }>;
}

export interface NormalizedHardwareModule {
  id: string;
  kind: 'ports' | 'console' | 'psu';
  media: CanonicalPortMedia;
  count: number;
  rows: 1 | 2;
  poe?: boolean;
  portNames: string[];
}

export interface NormalizedNetBoxDevice {
  vendor?: string;
  model: string;
  u: RackUnitHeight;
  modules: NormalizedHardwareModule[];
  ports: Array<{
    port: number;
    name: string;
    media: CanonicalPortMedia;
    poe?: 'af' | 'at' | 'bt' | boolean;
    reserved?: boolean;
    mode?: LinkMode;
  }>;
}

/**
 * Convert a NetBox `devicetype-library` YAML/JSON object directly into normalized
 * `@marrow/ui` bay modules and port metadata for `<SwitchUnit />` or `<ChassisFrame />`.
 */
export function fromNetBoxDeviceType(
  def: NetBoxDeviceTypeInput,
): NormalizedNetBoxDevice {
  const rawU = Math.max(1, Math.min(4, Math.round(def.u_height ?? 1)));
  const u = rawU as RackUnitHeight;
  const consoleList = def['console-ports'] ?? def.console_ports ?? [];
  const ifaceList = def.interfaces ?? [];
  const powerList = def['power-ports'] ?? def.power_ports ?? [];

  const modules: NormalizedHardwareModule[] = [];
  const ports: NormalizedNetBoxDevice['ports'] = [];

  for (const c of consoleList) {
    const media = normalizeNetBoxMedia(c.type ?? 'rj-45');
    modules.push({
      id: `console-${modules.length + 1}`,
      kind: 'console',
      media: media === 'rj45' ? 'console' : media,
      count: 1,
      rows: 1,
      portNames: [c.name],
    });
  }

  // Group contiguous data interfaces sharing the same normalized media
  let currentGroup: {
    media: CanonicalPortMedia;
    poe: boolean;
    names: string[];
  } | null = null;

  let portCounter = 1;
  for (const iface of ifaceList) {
    const media = normalizeNetBoxMedia(iface.type);
    if (media === 'virtual') continue;
    const isPoe = Boolean(iface.poe_mode === 'pse' || iface.poe_type);
    const poeTier: 'af' | 'at' | 'bt' | boolean | undefined = iface.poe_type
      ?.toLowerCase()
      .includes('type3') || iface.poe_type?.toLowerCase().includes('bt')
      ? 'bt'
      : iface.poe_type?.toLowerCase().includes('type2') ||
          iface.poe_type?.toLowerCase().includes('at')
        ? 'at'
        : isPoe
          ? 'af'
          : undefined;

    ports.push({
      port: portCounter++,
      name: iface.name,
      media,
      poe: poeTier,
      reserved: iface.mgmt_only,
    });

    if (currentGroup && currentGroup.media === media && !iface.mgmt_only) {
      currentGroup.names.push(iface.name);
      currentGroup.poe = currentGroup.poe || isPoe;
    } else {
      if (currentGroup) {
        modules.push({
          id: `ports-${modules.length + 1}`,
          kind: 'ports',
          media: currentGroup.media,
          count: currentGroup.names.length,
          rows: currentGroup.names.length >= 8 ? 2 : 1,
          poe: currentGroup.poe,
          portNames: currentGroup.names,
        });
      }
      currentGroup = {
        media,
        poe: isPoe,
        names: [iface.name],
      };
    }
  }
  if (currentGroup) {
    modules.push({
      id: `ports-${modules.length + 1}`,
      kind: 'ports',
      media: currentGroup.media,
      count: currentGroup.names.length,
      rows: currentGroup.names.length >= 8 ? 2 : 1,
      poe: currentGroup.poe,
      portNames: currentGroup.names,
    });
  }

  if (powerList.length > 0) {
    modules.push({
      id: 'psu-rear',
      kind: 'psu',
      media: 'power',
      count: powerList.length,
      rows: 1,
      portNames: powerList.map((p) => p.name),
    });
  }

  return {
    vendor: def.manufacturer,
    model: def.model,
    u,
    modules,
    ports,
  };
}
