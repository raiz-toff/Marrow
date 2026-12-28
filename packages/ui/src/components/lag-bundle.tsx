'use client';

import React, { useId, useState } from 'react';
import { cn, type DeviceStatus } from '../lib/utils.js';
import {
  HW_STROKE,
  HardwareCadDefs,
  SIGNAL_HEX,
  getHardwareCssVars,
  sanitizeSvgId,
} from './hardware-defs.js';

export interface LagMemberSpec {
  /** Member link interface pair (`"et1 ↔ et1"`, `"Gi1/0/1 ↔ eno1"`). */
  label?: string;
  /** Optional left port ID (`"et-0/0/0"`). */
  fromPort?: string;
  /** Optional right port ID (`"et-0/0/0"`). */
  toPort?: string;
  /** LACP member role (`"active"` collecting/distributing or `"standby"` hot-standby). @default "active" */
  role?: 'active' | 'standby';
  /** Per-member line rate (`"10G"`, `"25G"`). @default "25G" */
  speed?: string;
  /** LACP member state (`"up"` active, `"degraded"` hot-standby, `"down"` link fail). @default "up" */
  status?: DeviceStatus;
}

export interface LagBundleProps extends React.ComponentProps<'div'> {
  /** Logical port-channel / bond interface name (`"Port-Channel1"`, `"bond0"`, `"ae0"`). @default "po1" */
  name?: string;
  /** Alias for `name` (`"ae0"`, `"po1"`). */
  lagId?: string;
  /** Optional physical media slug (`"smf-os2"`, `"mmf-om4"`, `"dac"`). */
  media?: string;
  /** Optional numeric per-member line rate in Gbps (`10`, `25`, `100`) for automatic capacity derating (`200G / 400G`). */
  memberSpeedGbps?: number;
  /** Aggregation protocol (`"802.3ad LACP"`, `"MLAG / vPC"`, `"Static LAG"`). @default "802.3ad LACP" */
  protocol?: string;
  /** Left endpoint device (`"spine-01"`). @default "core-sw-01" */
  fromDevice?: string;
  /** Right endpoint device (`"leaf-01"`). @default "truenas-01" */
  toDevice?: string;
  /** Aggregate effective bandwidth (`"50G"`, `"40G"`). */
  aggregateSpeed?: string;
  /** Individual physical member strands (`2..8`). */
  members?: readonly LagMemberSpec[];
  /** Optional custom anodized terminal finish hex/CSS color. */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

const DEFAULT_MEMBERS: readonly LagMemberSpec[] = [
  { label: 'S1 ↔ sfp0', speed: '25G', status: 'up' },
  { label: 'S2 ↔ sfp1', speed: '25G', status: 'up' },
];

/**
 * `802.3ad LACP` & `MLAG` Multi-Strand `<LagBundle />` — draws parallel physical
 * member strands encircled at midpoint by an oblong LACP aggregation collar ring,
 * surfacing per-strand health (`collecting`, `standby`, `failed`) without hiding degraded links.
 */
export function LagBundle({
  name,
  lagId,
  media: _media,
  memberSpeedGbps,
  protocol = '802.3ad LACP',
  fromDevice = 'core-sw-01',
  toDevice = 'truenas-01',
  aggregateSpeed,
  members = DEFAULT_MEMBERS,
  surfaceColor,
  idPrefix,
  className,
  style,
  ...divProps
}: LagBundleProps) {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId, idPrefix);
  const [activeIdx, setActiveIdx] = useState(0);

  const bundleName = lagId ?? name ?? 'po1';
  const count = Math.max(1, members.length);
  const activeForwardingCount = members.filter(
    (m) => (m.status ?? 'up') === 'up' && (m.role ?? 'active') === 'active',
  ).length;
  const hasDown = members.some(
    (m) => m.status === 'down' || m.status === 'degraded',
  );
  const bundleHealth =
    activeForwardingCount === 0 ? 'down' : hasDown ? 'degraded' : 'up';
  const computedCapacity =
    memberSpeedGbps !== undefined
      ? `${activeForwardingCount * memberSpeedGbps}G / ${count * memberSpeedGbps}G`
      : undefined;
  const collarBadgeText = computedCapacity
    ? `${bundleName.toUpperCase()} · ${computedCapacity}`
    : `${bundleName} · ${protocol}`;
  const strandSpacing = 14;
  const bundleSpan = (count - 1) * strandSpacing;
  const viewW = 620;
  const viewH = Math.max(92, bundleSpan + 64);
  const midY = viewH / 2;
  const startY = midY - bundleSpan / 2;

  const leftBoxW = 138;
  const rightBoxW = 138;
  const lineStartX = 12 + leftBoxW;
  const lineEndX = viewW - 12 - rightBoxW;
  const midX = (lineStartX + lineEndX) / 2;
  const collarH = bundleSpan + 26;

  return (
    <div
      {...divProps}
      style={getHardwareCssVars(surfaceColor, style)}
      data-bundle-health={bundleHealth}
      className={cn('w-full select-none font-sans', className)}
    >
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        data-lag-bundle=""
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label={`${bundleName} ${protocol} link aggregation between ${fromDevice} and ${toDevice}`}
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />

        {/* Left & Right Device Chassis Endpoint Terminals */}
        <g transform={`translate(12, ${midY - Math.max(24, collarH / 2)})`}>
          <rect
            x="0"
            y="0"
            width={leftBoxW}
            height={Math.max(48, collarH)}
            rx="7"
            fill={`url(#${uid}-chassis)`}
            stroke={HW_STROKE}
            strokeWidth="1.25"
          />
          <text
            x="14"
            y={Math.max(48, collarH) / 2 - 3}
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '11px',
              fontWeight: 700,
              fill: 'var(--foreground)',
            }}
          >
            {fromDevice}
          </text>
          <text
            x="14"
            y={Math.max(48, collarH) / 2 + 12}
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '9.5px',
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--muted-foreground)',
            }}
          >
            {bundleName} ({activeForwardingCount}/{count} up)
          </text>
        </g>

        <g
          transform={`translate(${lineEndX}, ${midY - Math.max(24, collarH / 2)})`}
        >
          <rect
            x="0"
            y="0"
            width={rightBoxW}
            height={Math.max(48, collarH)}
            rx="7"
            fill={`url(#${uid}-chassis)`}
            stroke={HW_STROKE}
            strokeWidth="1.25"
          />
          <text
            x="14"
            y={Math.max(48, collarH) / 2 - 3}
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '11px',
              fontWeight: 700,
              fill: 'var(--foreground)',
            }}
          >
            {toDevice}
          </text>
          <text
            x="14"
            y={Math.max(48, collarH) / 2 + 12}
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '9.5px',
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--muted-foreground)',
            }}
          >
            {aggregateSpeed ??
              computedCapacity ??
              `${count}× ${members[0]?.speed ?? '25G'}`}
          </text>
        </g>

        {/* Parallel Member Strands */}
        {members.map((m, idx) => {
          const sy = startY + idx * strandSpacing;
          const status = m.status ?? 'up';
          const isStandby = m.role === 'standby';
          const memberLabel =
            m.label ?? `${m.fromPort ?? `p${idx}`} ↔ ${m.toPort ?? `p${idx}`}`;
          const color =
            status === 'down'
              ? '#fc7145'
              : status === 'degraded' || isStandby
                ? '#f2af54'
                : '#19A9B8';
          const isFocused = activeIdx === idx;

          return (
            <g
              key={idx}
              role="button"
              tabIndex={activeIdx === idx ? 0 : -1}
              aria-pressed={isFocused}
              aria-label={`LAG member ${memberLabel} (${m.speed ?? '25G'}, ${status})`}
              onMouseEnter={() => setActiveIdx(idx)}
              onFocus={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActiveIdx(Math.min(count - 1, idx + 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActiveIdx(Math.max(0, idx - 1));
                }
              }}
              className="cursor-pointer outline-none"
            >
              <line
                x1={lineStartX}
                y1={sy}
                x2={lineEndX}
                y2={sy}
                stroke={color}
                strokeWidth={isFocused ? 2.8 : 2}
                strokeDasharray={
                  status === 'down'
                    ? '4 3'
                    : status === 'degraded' || isStandby
                      ? '7 3'
                      : undefined
                }
              />
              <circle
                cx={lineStartX}
                cy={sy}
                r="3.2"
                fill={SIGNAL_HEX[status]}
                stroke="#09090b"
                strokeWidth="0.9"
              />
              <circle
                cx={lineEndX}
                cy={sy}
                r="3.2"
                fill={SIGNAL_HEX[status]}
                stroke="#09090b"
                strokeWidth="0.9"
              />
            </g>
          );
        })}

        {/* Oblong Midpoint LACP Aggregation Collar Ring & Protocol Pill */}
        <rect
          x={midX - 18}
          y={midY - collarH / 2}
          width="36"
          height={collarH}
          rx="18"
          fill="color-mix(in srgb, var(--background) 70%, transparent)"
          stroke="color-mix(in srgb, var(--foreground) 22%, var(--border))"
          strokeWidth="1.4"
        />
        <g transform={`translate(${midX - 72}, 4)`}>
          <rect
            x="0"
            y="0"
            width="144"
            height="19"
            rx="9.5"
            fill="var(--card)"
            stroke={HW_STROKE}
            strokeWidth="1"
          />
          <text
            x="72"
            y="12.8"
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '9px',
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--foreground)',
            }}
          >
            {collarBadgeText}
          </text>
        </g>

        {/* Active Strand Readout Caption at Bottom */}
        {members[activeIdx] && (
          <text
            x={midX}
            y={viewH - 4}
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '9.5px',
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--muted-foreground)',
            }}
          >
            Member {activeIdx + 1}:{' '}
            {members[activeIdx]!.label ??
              `${members[activeIdx]!.fromPort ?? ''} ↔ ${members[activeIdx]!.toPort ?? ''}`}{' '}
            ·{' '}
            {members[activeIdx]!.speed ??
              (memberSpeedGbps ? `${memberSpeedGbps}G` : '25G')}{' '}
            · {(members[activeIdx]!.status ?? 'up').toUpperCase()}
          </text>
        )}
      </svg>
    </div>
  );
}
