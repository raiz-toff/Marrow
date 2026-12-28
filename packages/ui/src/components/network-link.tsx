'use client';

import React from 'react';
import { cn, type DeviceStatus, type LinkMode } from '../lib/utils.js';
import { SIGNAL_HEX } from './hardware-defs.js';
import { formatPoeTier } from './cable-badge.js';

export type DiagramLinkKind =
  | 'copper'
  | 'fiber'
  | 'dac'
  | 'pon'
  | 'coax'
  | 'wireless'
  | 'virtual'
  | 'wan'
  | 'serial'
  | 'power'
  | 'console';

export type DiagramLinkSpeed =
  | '10M'
  | '100M'
  | '1G'
  | '2.5G'
  | '5G'
  | '10G'
  | '25G'
  | '40G'
  | '100G'
  | '400G';

export type DiagramTunnelEncap =
  | 'wireguard'
  | 'ipsec'
  | 'vxlan'
  | 'gre'
  | 'mpls'
  | 'geneve'
  | 'dmvpn'
  | 'l2tp'
  | 'ssl';

export type DiagramRoutingProtocol =
  | 'ospf'
  | 'ebgp'
  | 'ibgp'
  | 'bgp'
  | 'eigrp'
  | 'isis'
  | 'rip'
  | 'static';

export type DiagramChipGlyph =
  | 'lock'
  | 'bundle'
  | 'vlan'
  | 'proto'
  | 'hop'
  | 'stack'
  | 'bolt'
  | 'wifi';

const ENCAP_LABELS: Readonly<Record<string, string>> = {
  ipsec: 'IPsec',
  gre: 'GRE',
  vxlan: 'VXLAN',
  wireguard: 'WG',
  dmvpn: 'DMVPN',
  mpls: 'MPLS',
  l2tp: 'L2TP',
  geneve: 'Geneve',
  ssl: 'SSL',
};

const PROTO_LABELS: Readonly<Record<string, string>> = {
  ospf: 'OSPF',
  ebgp: 'eBGP',
  ibgp: 'iBGP',
  bgp: 'BGP',
  eigrp: 'EIGRP',
  isis: 'IS-IS',
  rip: 'RIP',
  static: 'static',
};

const KIND_DEFAULT_HEX: Readonly<Record<DiagramLinkKind, string>> = {
  copper: '#58a9e9',
  fiber: '#19A9B8',
  dac: '#737373',
  pon: '#4cbc64',
  coax: '#737373',
  wireless: '#19A9B8',
  virtual: '#737373',
  wan: '#19A9B8',
  serial: '#737373',
  power: '#f2af54',
  console: '#19A9B8',
};

export interface ResolvedNetworkLinkStyle {
  effectiveMode?: LinkMode;
  strokeColor: string;
  strokeWidth: number;
  doubleRail: boolean;
  dashArray?: string;
  lineCap: 'butt' | 'round';
  chipText?: string;
  chipGlyph?: DiagramChipGlyph;
}

export interface NetworkLinkSpecInput {
  kind?: DiagramLinkKind;
  mode?: LinkMode;
  speed?: DiagramLinkSpeed | string;
  vlans?: string | number;
  encap?: DiagramTunnelEncap | string;
  protocol?: DiagramRoutingProtocol | string;
  lag?: string;
  poe?: boolean | 'af' | 'at' | 'bt';
  ssid?: string;
  status?: DeviceStatus;
  color?: string;
  label?: string;
}

/**
 * Resolve exact stroke width, dash array, double-rail casing, signal color, and
 * midpoint chip glyph in 1:1 visual parity with `@marrow/visual` (ADR-0009).
 */
export function resolveNetworkLinkStyle(
  input: NetworkLinkSpecInput,
): ResolvedNetworkLinkStyle {
  const status = input.status ?? 'up';
  const effectiveMode: LinkMode | undefined =
    input.mode ?? (input.encap ? 'tunnel' : undefined);
  const spd = (input.speed ?? '').toUpperCase();

  let strokeWidth = 1.8;
  if (spd === '10G' || spd === '25G') strokeWidth = 3;
  else if (spd === '40G' || spd === '100G' || spd === '400G') strokeWidth = 4.5;

  let doubleRail = false;
  let dashArray: string | undefined;
  let lineCap: 'butt' | 'round' = 'butt';

  // Kind-level physical stroke patterns
  if (input.kind === 'console') {
    dashArray = '7 3 1.5 3';
    lineCap = 'round';
  } else if (input.kind === 'wireless') {
    dashArray = '3 5';
    lineCap = 'round';
  } else if (input.kind === 'virtual') {
    dashArray = '4 4';
  } else if (input.kind === 'serial') {
    dashArray = '2 4';
    lineCap = 'round';
  }

  // Mode-level logical stroke patterns (ADR-0009 precedence)
  if (effectiveMode === 'trunk') {
    doubleRail = true;
    strokeWidth = 4.6;
  } else if (effectiveMode === 'tunnel') {
    dashArray = '9 6';
    lineCap = 'butt';
  } else if (effectiveMode === 'peering') {
    dashArray = '1.6 5.2';
    lineCap = 'round';
  } else if (effectiveMode === 'stack') {
    strokeWidth = 5.2;
    lineCap = 'round';
    dashArray = undefined;
  }

  // Status-level dash & color precedence (alarms win on top)
  if (status === 'planned') {
    dashArray = '2 7';
    lineCap = 'round';
    doubleRail = false;
  } else if (status === 'degraded') {
    dashArray = '12 6';
    lineCap = 'butt';
  }

  const poeText = formatPoeTier(input.poe);
  const baseColor =
    input.color ??
    (poeText && !input.kind
      ? '#f2af54'
      : input.kind
        ? KIND_DEFAULT_HEX[input.kind]
        : effectiveMode === 'trunk' || effectiveMode === 'tunnel'
          ? '#19A9B8'
          : '#58a9e9');

  const strokeColor =
    status !== 'up' ? SIGNAL_HEX[status] : baseColor;

  // Midpoint semantic chip + glyph resolution (matches `linkPresentation` in @marrow/visual)
  let chipText: string | undefined;
  let chipGlyph: DiagramChipGlyph | undefined;

  if (input.lag) {
    chipText = input.lag.toUpperCase();
    chipGlyph = 'bundle';
  } else if (effectiveMode === 'access' && input.vlans !== undefined) {
    chipText = `v${input.vlans}`;
    chipGlyph = 'vlan';
  } else if (effectiveMode === 'trunk') {
    chipText = input.vlans !== undefined ? String(input.vlans) : 'trunk';
    chipGlyph = 'vlan';
  } else if (effectiveMode === 'routed' && input.protocol) {
    chipText =
      PROTO_LABELS[input.protocol.toLowerCase()] ??
      input.protocol.toUpperCase();
    chipGlyph = 'hop';
  } else if (effectiveMode === 'tunnel') {
    chipText = input.encap
      ? (ENCAP_LABELS[input.encap.toLowerCase()] ?? input.encap.toUpperCase())
      : 'VPN';
    chipGlyph = 'lock';
  } else if (effectiveMode === 'peering') {
    chipText = input.protocol
      ? (PROTO_LABELS[input.protocol.toLowerCase()] ??
        input.protocol.toUpperCase())
      : 'peer';
    chipGlyph = 'proto';
  } else if (effectiveMode === 'stack') {
    chipText = 'stack';
    chipGlyph = 'stack';
  } else if (input.kind === 'power') {
    chipText = input.label ?? 'UPS';
    chipGlyph = 'bolt';
  } else if (input.kind === 'console') {
    chipText = input.label ?? 'KVM';
    chipGlyph = 'hop';
  } else if (input.kind === 'wireless') {
    chipText = input.ssid ?? input.label ?? 'Wi-Fi';
    chipGlyph = 'wifi';
  } else if (input.label) {
    chipText = input.label;
  }

  if (poeText && !input.lag) {
    chipText = chipText ? `${chipText} · ${poeText}` : poeText;
    chipGlyph = 'bolt';
  }

  return {
    effectiveMode,
    strokeColor,
    strokeWidth,
    doubleRail,
    dashArray,
    lineCap,
    chipText,
    chipGlyph,
  };
}

function MidpointGlyphSvg({
  glyph,
  x,
  y,
  color,
}: {
  glyph: DiagramChipGlyph;
  x: number;
  y: number;
  color: string;
}) {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      fill="none"
      stroke={color}
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyph === 'lock' && (
        <>
          <rect x="-3.4" y="-0.6" width="6.8" height="5" rx="1.1" />
          <path d="M-2 -0.6V-2.4a2 2 0 0 1 4 0v1.8" />
        </>
      )}
      {glyph === 'bundle' && (
        <>
          <ellipse cx="0" cy="0" rx="2.8" ry="4.2" />
          <line x1="-4.8" y1="-1.8" x2="4.8" y2="-1.8" />
          <line x1="-4.8" y1="1.8" x2="4.8" y2="1.8" />
        </>
      )}
      {glyph === 'vlan' && (
        <>
          <path d="M-3.8 -3.5H1.2L4.2 0L1.2 3.5H-3.8Z" />
          <circle cx="-1.3" cy="0" r="0.8" fill={color} stroke="none" />
        </>
      )}
      {glyph === 'proto' && (
        <>
          <circle cx="-2.8" cy="0" r="1.4" />
          <circle cx="2.8" cy="0" r="1.4" />
          <line x1="-1.2" y1="0" x2="1.2" y2="0" />
        </>
      )}
      {glyph === 'hop' && (
        <>
          <line x1="-4" y1="0" x2="3.2" y2="0" />
          <polyline points="0.6,-2.6 3.5,0 0.6,2.6" />
        </>
      )}
      {glyph === 'stack' && (
        <>
          <rect x="-4" y="-3.4" width="8" height="2.6" rx="0.7" />
          <rect x="-4" y="0.8" width="8" height="2.6" rx="0.7" />
        </>
      )}
      {glyph === 'bolt' && (
        <polygon
          points="0.8,-4.4 -3.2,0.5 -0.2,0.5 -1,4.4 3.2,-0.7 0.2,-0.7"
          fill={color}
          stroke="none"
        />
      )}
      {glyph === 'wifi' && (
        <>
          <path d="M-4 -1.4a5.6 5.6 0 0 1 8 0" />
          <path d="M-2.2 0.8a3 3 0 0 1 4.4 0" />
          <circle cx="0" cy="3" r="0.9" fill={color} stroke="none" />
        </>
      )}
    </g>
  );
}

export interface NetworkLinkProps
  extends Omit<React.ComponentProps<'div'>, 'color'>,
    NetworkLinkSpecInput {
  /** Source interface or endpoint token (`"Gi1/0/1"`, `"eth0"`). */
  fromPort?: string;
  /** Destination interface or endpoint token (`"et-0/0/48"`, `"wg0"`). */
  toPort?: string;
  /** Animate directional traffic flow dashes (`prefers-reduced-motion` safe). @default false */
  animated?: boolean;
}

/**
 * Semantic network diagram edge component implementing Marrow's ADR-0009 visual
 * grammar (solid access/routed, double-rail 802.1Q trunk, dashed VPN tunnel,
 * dotted BGP/OSPF peering, thick stack bar, RF wireless, OOB console, and PoE/UPS power).
 */
export function NetworkLink({
  kind,
  mode,
  speed,
  vlans,
  encap,
  protocol,
  lag,
  poe,
  ssid,
  status = 'up',
  color,
  label,
  fromPort,
  toPort,
  animated = false,
  className,
  ...props
}: NetworkLinkProps) {
  const resolved = resolveNetworkLinkStyle({
    kind,
    mode,
    speed,
    vlans,
    encap,
    protocol,
    lag,
    poe,
    ssid,
    status,
    color,
    label,
  });

  const W = 248;
  const H = 34;
  const cy = H / 2;
  const chipLabel = resolved.chipText;
  const hasGlyph = Boolean(resolved.chipGlyph);
  const chipW = chipLabel
    ? Math.max(
        42,
        Math.min(136, chipLabel.length * 6.5 + (hasGlyph ? 24 : 14)),
      )
    : 0;
  const chipX = (W - chipW) / 2;

  return (
    <div
      data-network-link=""
      data-link-kind={kind}
      data-link-mode={resolved.effectiveMode}
      data-link-status={status}
      className={cn('inline-flex w-full items-center gap-2 select-none', className)}
      {...props}
    >
      {fromPort && (
        <span className="shrink-0 rounded-lg bg-muted px-2 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
          {fromPort}
        </span>
      )}

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-8 min-w-[160px] flex-1 overflow-visible"
        role="img"
        aria-label={
          [
            kind,
            resolved.effectiveMode,
            speed,
            chipLabel,
            status !== 'up' ? status : undefined,
          ]
            .filter(Boolean)
            .join(' · ') || 'network link'
        }
      >
        {/* Endpoint terminal anchor dots */}
        <circle cx="5" cy={cy} r="2.8" fill={resolved.strokeColor} />
        <circle cx={W - 5} cy={cy} r="2.8" fill={resolved.strokeColor} />

        {/* Main Semantic Edge Stroke */}
        {resolved.doubleRail ? (
          <g data-edge-pattern="double-rail">
            <line
              x1="7"
              y1={cy}
              x2={W - 7}
              y2={cy}
              stroke={resolved.strokeColor}
              strokeWidth={resolved.strokeWidth}
              strokeDasharray={resolved.dashArray}
              strokeLinecap={resolved.lineCap}
            />
            {/* Background-colored center slot carving two crisp parallel trunk rails */}
            <line
              x1="7"
              y1={cy}
              x2={W - 7}
              y2={cy}
              stroke="var(--background)"
              strokeWidth="1.75"
            />
          </g>
        ) : (
          <line
            x1="7"
            y1={cy}
            x2={W - 7}
            y2={cy}
            stroke={resolved.strokeColor}
            strokeWidth={resolved.strokeWidth}
            strokeDasharray={animated && status === 'up' ? '8 6' : resolved.dashArray}
            strokeLinecap={resolved.lineCap}
            className={cn(
              animated &&
                status === 'up' &&
                'motion-safe:[animation:pulse_1.6s_cubic-bezier(0.2,0,0,1)_infinite]',
            )}
          />
        )}

        {/* Down Fault Break Cross Marker (when no midpoint chip covers center, or beside chip) */}
        {status === 'down' && !chipLabel && (
          <g transform={`translate(${W / 2}, ${cy})`}>
            <circle r="7.5" fill="var(--card)" stroke="#fc7145" strokeWidth="1.2" />
            <path
              d="M-2.8 -2.8L2.8 2.8M2.8 -2.8L-2.8 2.8"
              stroke="#fc7145"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Midpoint Semantic Pill + ADR-0009 Glyph */}
        {chipLabel && (
          <g transform={`translate(${chipX}, ${cy - 9.5})`}>
            <rect
              x="0"
              y="0"
              width={chipW}
              height="19"
              rx="6"
              fill="var(--card)"
              stroke={
                status === 'down'
                  ? '#fc7145'
                  : status === 'degraded'
                    ? '#f2af54'
                    : 'var(--border)'
              }
              strokeWidth="1.1"
            />
            {resolved.chipGlyph && (
              <MidpointGlyphSvg
                glyph={resolved.chipGlyph}
                x={10}
                y={9.5}
                color={resolved.strokeColor}
              />
            )}
            <text
              x={hasGlyph ? (chipW + 15) / 2 : chipW / 2}
              y="13"
              textAnchor="middle"
              fill="var(--foreground)"
              fontSize="10"
              fontFamily="var(--font-mono), ui-monospace, monospace"
              fontWeight="600"
            >
              {chipLabel}
            </text>
          </g>
        )}
      </svg>

      {toPort && (
        <span className="shrink-0 rounded-lg bg-muted px-2 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
          {toPort}
        </span>
      )}
    </div>
  );
}

export interface CableLegendEntry extends NetworkLinkSpecInput {
  title: string;
}

const DEFAULT_LEGEND_ENTRIES: readonly CableLegendEntry[] = [
  { title: 'Access Copper / PoE+', kind: 'copper', mode: 'access', vlans: 20, poe: 'at' },
  { title: '802.1Q VLAN Trunk', kind: 'fiber', mode: 'trunk', vlans: '10,20,30' },
  { title: 'L3 Routed / 100G Optical', kind: 'fiber', mode: 'routed', protocol: 'ospf', speed: '100G' },
  { title: 'LACP Aggregated Bundle', kind: 'dac', mode: 'trunk', lag: 'po1', speed: '25G' },
  { title: 'Encrypted Overlay Tunnel', mode: 'tunnel', encap: 'wireguard' },
  { title: 'BGP / Control Peering', mode: 'peering', protocol: 'ebgp' },
  { title: 'Chassis Stack / Backplane', mode: 'stack' },
  { title: 'Wi-Fi / RF Wireless', kind: 'wireless', ssid: 'Corp-6E' },
  { title: 'OOB Serial / KVM Console', kind: 'console' },
  { title: 'UPS / Redundant PDU Power', kind: 'power', label: 'PDU-A' },
];

export interface CableLegendProps extends React.ComponentProps<'div'> {
  /** Custom legend entries (defaults to the 10 canonical Marrow network diagram link types). */
  entries?: readonly CableLegendEntry[];
  /** Grid column layout (`1` or `2`). @default 2 */
  columns?: 1 | 2;
}

/**
 * Hairline 1px diagram cable key displaying Marrow's canonical physical and logical link semantics.
 */
export function CableLegend({
  entries = DEFAULT_LEGEND_ENTRIES,
  columns = 2,
  className,
  ...props
}: CableLegendProps) {
  return (
    <div
      data-cable-legend=""
      className={cn(
        'grid w-full gap-px overflow-hidden rounded-2xl border border-border bg-border',
        columns === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1',
        className,
      )}
      {...props}
    >
      {entries.map((entry, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-3 bg-background px-3.5 py-2"
        >
          <span className="truncate text-xs font-medium text-foreground">
            {entry.title}
          </span>
          <div className="w-44 shrink-0">
            <NetworkLink {...entry} />
          </div>
        </div>
      ))}
    </div>
  );
}
