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

export type BreakoutPreset =
  | 'qsfp28-to-4x-sfp28'
  | 'qsfpdd-to-4x-qsfp28'
  | 'mpo12-to-6x-lc'
  | 'mpo12-to-6xlc-om4';

export interface BreakoutLaneSpec {
  /** 1-based breakout channel (`1..8`). */
  lane: number;
  /** Sub-interface designation (`"et-0/0/1:1"`, `"Ch 1"`). */
  label?: string;
  /** Connected leaf / server endpoint (`"leaf-01:et1"`, `"pve-01:sfp0"`). */
  peer?: string;
  /** Per-lane speed (`"25G"`, `"100G"`, `"10G"`). */
  speed?: string;
  /** Operational lane status. @default "up" */
  status?: DeviceStatus;
  /** Optional signal hex override. */
  color?: string;
}

export interface BreakoutHarnessProps extends React.ComponentProps<'div'> {
  /** Optical / DAC breakout assembly preset. @default "qsfp28-to-4x-sfp28" */
  preset?: BreakoutPreset;
  /** Origin spine/core trunk port (`"spine-01:et-0/0/32"`). @default "spine-01:Q1" */
  trunkPort?: string;
  /** Splitter boot silkscreen stamp (`"MPO-12 → 4×25G"`). */
  splitterLabel?: string;
  /** Media jacket class (`"dac"`, `"om4"`, `"os2"`). @default "om4" */
  media?: 'dac' | 'om4' | 'os2' | string;
  /** Optional MPO fiber polarity (`"type-a"`, `"type-b"`, `"type-c"`). */
  polarity?: 'type-a' | 'type-b' | 'type-c';
  /** Individual fan-out branch lanes. */
  lanes?: readonly BreakoutLaneSpec[];
  /** Optional custom anodized housing finish hex/CSS color. */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

const PRESET_META: Record<
  BreakoutPreset,
  { count: number; trunkRate: string; laneRate: string; boot: string; mpo?: boolean }
> = {
  'qsfp28-to-4x-sfp28': {
    count: 4,
    trunkRate: '100G QSFP28',
    laneRate: '25G',
    boot: '100G → 4×25G',
  },
  'qsfpdd-to-4x-qsfp28': {
    count: 4,
    trunkRate: '400G QSFP-DD',
    laneRate: '100G',
    boot: '400G → 4×100G',
  },
  'mpo12-to-6x-lc': {
    count: 6,
    trunkRate: 'MPO-12 Trunk',
    laneRate: '10G LC',
    boot: 'MPO-12 → 6×LC',
    mpo: true,
  },
  'mpo12-to-6xlc-om4': {
    count: 6,
    trunkRate: 'MPO-12 OM4',
    laneRate: '10G LC',
    boot: 'MPO-12 → 6×LC',
    mpo: true,
  },
};

const MEDIA_JACKET_HEX = {
  dac: '#737373',
  om4: '#19A9B8',
  os2: '#f2af54',
};

/**
 * `1 → N` High-Speed Optical & Twinax `<BreakoutHarness />` (`QSFP28 → 4×25G SFP28`,
 * `400G QSFP-DD → 4×100G`, `MPO-12 → 6×LC Duplex`) rendered as a single interactive SVG.
 */
export function BreakoutHarness({
  preset = 'qsfp28-to-4x-sfp28',
  trunkPort = 'spine-01:Q1',
  splitterLabel,
  media = 'om4',
  polarity,
  lanes = [],
  surfaceColor,
  idPrefix,
  className,
  style,
  ...divProps
}: BreakoutHarnessProps) {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId, idPrefix);
  const meta =
    PRESET_META[preset as BreakoutPreset] ?? PRESET_META['qsfp28-to-4x-sfp28'];
  const jacketColor =
    MEDIA_JACKET_HEX[media as keyof typeof MEDIA_JACKET_HEX] ?? '#19A9B8';

  const laneMap = new Map(lanes.map((l) => [l.lane, l]));
  const resolvedLanes: BreakoutLaneSpec[] = Array.from(
    { length: meta.count },
    (_, idx) => {
      const num = idx + 1;
      const custom = laneMap.get(num);
      const mpoPairLabel =
        meta.mpo && polarity === 'type-b'
          ? `F${num}⇄F${13 - num}`
          : meta.mpo && polarity === 'type-c'
            ? `F${num * 2 - 1}⇄F${num * 2}`
            : undefined;
      return {
        lane: num,
        label: custom?.label ?? mpoPairLabel ?? `:${num}`,
        peer: custom?.peer ?? `leaf-0${num}:S1`,
        speed: custom?.speed ?? meta.laneRate,
        status: custom?.status ?? 'up',
        color: custom?.color,
      };
    },
  );

  const [focusedLane, setFocusedLane] = useState<number>(1);
  const rowPitch = 34;
  const padY = 20;
  const viewW = 640;
  const viewH = padY * 2 + (resolvedLanes.length - 1) * rowPitch + 24;
  const midY = viewH / 2;

  const trunkStartX = 162;
  const bootX = 248;
  const bootW = 104;
  const fanStartX = bootX + bootW;
  const fanEndX = 468;

  return (
    <div
      {...divProps}
      className={cn('w-full select-none font-sans', className)}
    >
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        data-breakout-harness=""
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label={`${meta.boot} breakout harness from ${trunkPort}`}
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />

        {/* Left Trunk QSFP28 / MPO Transceiver Housing */}
        <g transform={`translate(8, ${midY - 22})`}>
          <rect
            x="0"
            y="0"
            width="154"
            height="44"
            rx="6"
            fill={`url(#${uid}-chassis)`}
            stroke={HW_STROKE}
            strokeWidth="1.25"
          />
          <rect
            x="146"
            y="11"
            width="10"
            height="22"
            rx="2"
            fill={jacketColor}
            stroke="#09090b"
            strokeWidth="0.9"
          />
          <text
            x="12"
            y="19"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '11px',
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--foreground)',
            }}
          >
            {trunkPort}
          </text>
          <text
            x="12"
            y="33"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '9.5px',
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--muted-foreground)',
            }}
          >
            {meta.trunkRate}
          </text>
        </g>

        {/* Primary High-Capacity Trunk Stem (4.5px stroke) */}
        <line
          x1={trunkStartX}
          y1={midY}
          x2={bootX}
          y2={midY}
          stroke={jacketColor}
          strokeWidth="4.8"
          strokeLinecap="round"
        />

        {/* Molded Breakout Splitter Boot Capsule */}
        <g transform={`translate(${bootX}, ${midY - 16})`}>
          <rect
            x="0"
            y="0"
            width={bootW}
            height="32"
            rx="7"
            fill={`url(#${uid}-metal)`}
            stroke={HW_STROKE}
            strokeWidth="1.2"
          />
          <text
            x={bootW / 2}
            y="19.5"
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '9.5px',
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--foreground)',
            }}
          >
            {splitterLabel ??
              (polarity
                ? `${meta.boot} · ${polarity.toUpperCase()}`
                : meta.boot)}
          </text>
        </g>

        {/* N Deterministic Smooth S-Curve Fan-Out Branches + Endpoint Plugs */}
        {resolvedLanes.map((ln, idx) => {
          const ly = padY + 12 + idx * rowPitch;
          const status = ln.status ?? 'up';
          const isFocused = focusedLane === ln.lane;
          const stroke =
            status === 'down'
              ? '#fc7145'
              : status === 'degraded'
                ? '#f2af54'
                : (ln.color ?? jacketColor);
          const c1x = fanStartX + 46;
          const c2x = fanEndX - 46;
          const pathD = `M ${fanStartX} ${midY} C ${c1x} ${midY}, ${c2x} ${ly}, ${fanEndX} ${ly}`;

          return (
            <g
              key={ln.lane}
              role="button"
              tabIndex={focusedLane === ln.lane ? 0 : -1}
              aria-pressed={isFocused}
              aria-label={`Breakout lane ${ln.lane} (${ln.speed}) to ${ln.peer}`}
              onMouseEnter={() => setFocusedLane(ln.lane)}
              onFocus={() => setFocusedLane(ln.lane)}
              onClick={() => setFocusedLane(ln.lane)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setFocusedLane(Math.min(resolvedLanes.length, ln.lane + 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setFocusedLane(Math.max(1, ln.lane - 1));
                }
              }}
              className="cursor-pointer outline-none"
            >
              <path
                d={pathD}
                fill="none"
                stroke={stroke}
                strokeWidth={isFocused ? 2.8 : 1.85}
                strokeDasharray={status === 'down' ? '4 3' : undefined}
              />

              {/* Destination SFP28 / LC Duplex Connector Terminal */}
              <g transform={`translate(${fanEndX}, ${ly - 13})`}>
                <rect
                  x="0"
                  y="4"
                  width="8"
                  height="18"
                  rx="1.8"
                  fill={stroke}
                />
                <rect
                  x="8"
                  y="0"
                  width="156"
                  height="26"
                  rx="5"
                  fill={`url(#${uid}-chassis)`}
                  stroke={isFocused ? '#19A9B8' : HW_STROKE}
                  strokeWidth={isFocused ? 1.5 : 1.1}
                />
                <circle
                  cx="18"
                  cy="13"
                  r="2.8"
                  fill={SIGNAL_HEX[status]}
                />
                <text
                  x="26"
                  y="16.5"
                  style={{
                    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                    fontSize: '10px',
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    fill: 'var(--foreground)',
                  }}
                >
                  {ln.label} · {ln.peer}
                </text>
                <text
                  x="156"
                  y="16.5"
                  textAnchor="end"
                  style={{
                    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                    fontSize: '9px',
                    fontVariantNumeric: 'tabular-nums',
                    fill: 'var(--muted-foreground)',
                  }}
                >
                  {ln.speed}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
