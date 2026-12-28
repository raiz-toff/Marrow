'use client';

import React, { useId, useState } from 'react';
import { cn } from '../lib/utils.js';
import { HW_STROKE, HardwareCadDefs, sanitizeSvgId } from './hardware-defs.js';

export type PinoutStandard = 'T568B' | 'T568A' | 'crossover' | 'rollover';

export interface PinoutStripProps extends React.ComponentProps<'div'> {
  /** RJ45 8P8C wiring termination standard (`"T568B"`, `"T568A"`, `"crossover"`, `"rollover"` Cisco serial console). @default "T568B" */
  standard?: PinoutStandard;
  /** Left plug label. @default "Plug A · 8P8C" */
  plugALabel?: string;
  /** Right plug label. @default "Plug B · 8P8C" */
  plugBLabel?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

interface WireConductor {
  pinA: number;
  pinB: number;
  pair: string;
  name: string;
  signal: string;
  baseHex: string;
  striped: boolean;
}

// Marrow RN/T568B signature twisted-pair pigments
const PIGMENT = {
  orange: '#D9711F',
  green: '#2E7D46',
  blue: '#2B5799',
  brown: '#63452E',
  cream: '#F1EBDE',
};

const T568B_PINS: ReadonlyArray<Omit<WireConductor, 'pinB'>> = [
  { pinA: 1, pair: 'P2', name: 'White/Orange', signal: 'BI_DA+', baseHex: PIGMENT.orange, striped: true },
  { pinA: 2, pair: 'P2', name: 'Orange', signal: 'BI_DA-', baseHex: PIGMENT.orange, striped: false },
  { pinA: 3, pair: 'P3', name: 'White/Green', signal: 'BI_DB+', baseHex: PIGMENT.green, striped: true },
  { pinA: 4, pair: 'P1', name: 'Blue', signal: 'BI_DC+', baseHex: PIGMENT.blue, striped: false },
  { pinA: 5, pair: 'P1', name: 'White/Blue', signal: 'BI_DC-', baseHex: PIGMENT.blue, striped: true },
  { pinA: 6, pair: 'P3', name: 'Green', signal: 'BI_DB-', baseHex: PIGMENT.green, striped: false },
  { pinA: 7, pair: 'P4', name: 'White/Brown', signal: 'BI_DD+', baseHex: PIGMENT.brown, striped: true },
  { pinA: 8, pair: 'P4', name: 'Brown', signal: 'BI_DD-', baseHex: PIGMENT.brown, striped: false },
];

const T568A_PINS: ReadonlyArray<Omit<WireConductor, 'pinB'>> = [
  { pinA: 1, pair: 'P3', name: 'White/Green', signal: 'BI_DA+', baseHex: PIGMENT.green, striped: true },
  { pinA: 2, pair: 'P3', name: 'Green', signal: 'BI_DA-', baseHex: PIGMENT.green, striped: false },
  { pinA: 3, pair: 'P2', name: 'White/Orange', signal: 'BI_DB+', baseHex: PIGMENT.orange, striped: true },
  { pinA: 4, pair: 'P1', name: 'Blue', signal: 'BI_DC+', baseHex: PIGMENT.blue, striped: false },
  { pinA: 5, pair: 'P1', name: 'White/Blue', signal: 'BI_DC-', baseHex: PIGMENT.blue, striped: true },
  { pinA: 6, pair: 'P2', name: 'Orange', signal: 'BI_DB-', baseHex: PIGMENT.orange, striped: false },
  { pinA: 7, pair: 'P4', name: 'White/Brown', signal: 'BI_DD+', baseHex: PIGMENT.brown, striped: true },
  { pinA: 8, pair: 'P4', name: 'Brown', signal: 'BI_DD-', baseHex: PIGMENT.brown, striped: false },
];

function resolveConductors(standard: PinoutStandard): WireConductor[] {
  const base = standard === 'T568A' ? T568A_PINS : T568B_PINS;
  const crossMap: Record<number, number> = {
    1: 3,
    2: 6,
    3: 1,
    4: 4,
    5: 5,
    6: 2,
    7: 7,
    8: 8,
  };
  return base.map((c) => ({
    ...c,
    pinB:
      standard === 'rollover'
        ? 9 - c.pinA
        : standard === 'crossover'
          ? crossMap[c.pinA]!
          : c.pinA,
  }));
}

/**
 * `8P8C` (`RJ45`) Twisted-Pair `<PinoutStrip />` (`T568B`, `T568A`, `crossover`,
 * and Cisco `rollover` serial console `1→8..8→1`) using Marrow's authentic T568B pigments.
 */
export function PinoutStrip({
  standard = 'T568B',
  plugALabel,
  plugBLabel,
  idPrefix,
  className,
  ...divProps
}: PinoutStripProps) {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId, idPrefix);
  const conductors = resolveConductors(standard);
  const [focusedPin, setFocusedPin] = useState<number>(1);

  const viewW = 620;
  const rowPitch = 19;
  const topPad = 30;
  const viewH = topPad + 7 * rowPitch + 26;
  const plugAW = 136;
  const plugBW = 136;
  const startX = 12 + plugAW;
  const endX = viewW - 12 - plugBW;

  const labelA = plugALabel ?? `Plug A · ${standard === 'T568A' ? 'T568A' : 'T568B'}`;
  const labelB =
    plugBLabel ??
    `Plug B · ${
      standard === 'crossover'
        ? 'T568A (Cross)'
        : standard === 'rollover'
          ? 'Reversed (8..1)'
          : standard
    }`;

  return (
    <div {...divProps} className={cn('w-full select-none font-sans', className)}>
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        data-pinout-strip=""
        data-standard={standard}
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label={`${standard} 8P8C RJ45 conductor pinout diagram`}
      >
        <HardwareCadDefs uid={uid} />

        {/* Left & Right 8P8C Plug Housings */}
        <rect
          x="12"
          y="8"
          width={plugAW}
          height={viewH - 16}
          rx="6"
          fill={`url(#${uid}-chassis)`}
          stroke={HW_STROKE}
          strokeWidth="1.2"
        />
        <text
          x="22"
          y="21"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '9px',
            fontWeight: 700,
            fill: 'var(--muted-foreground)',
          }}
        >
          {labelA}
        </text>

        <rect
          x={endX}
          y="8"
          width={plugBW}
          height={viewH - 16}
          rx="6"
          fill={`url(#${uid}-chassis)`}
          stroke={HW_STROKE}
          strokeWidth="1.2"
        />
        <text
          x={endX + 12}
          y="21"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '9px',
            fontWeight: 700,
            fill: 'var(--muted-foreground)',
          }}
        >
          {labelB}
        </text>

        {/* 8 Deterministic Twisted-Pair Conductors */}
        {conductors.map((c) => {
          const yA = topPad + (c.pinA - 1) * rowPitch;
          const yB = topPad + (c.pinB - 1) * rowPitch;
          const isFocused = focusedPin === c.pinA;
          const c1x = startX + 95;
          const c2x = endX - 95;
          const d = `M ${startX} ${yA} C ${c1x} ${yA}, ${c2x} ${yB}, ${endX} ${yB}`;

          return (
            <g
              key={c.pinA}
              role="button"
              tabIndex={focusedPin === c.pinA ? 0 : -1}
              aria-pressed={isFocused}
              aria-label={`Pin ${c.pinA} (${c.name}, ${c.signal}) to Pin ${c.pinB}`}
              onMouseEnter={() => setFocusedPin(c.pinA)}
              onFocus={() => setFocusedPin(c.pinA)}
              onClick={() => setFocusedPin(c.pinA)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setFocusedPin(Math.min(8, c.pinA + 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setFocusedPin(Math.max(1, c.pinA - 1));
                }
              }}
              className="cursor-pointer outline-none"
            >
              {/* Solid jacket stroke + White/* cream tracer dashes */}
              <path
                d={d}
                fill="none"
                stroke="#09090b"
                strokeWidth={isFocused ? 5.2 : 4}
                strokeLinecap="round"
              />
              <path
                d={d}
                fill="none"
                stroke={c.baseHex}
                strokeWidth={isFocused ? 3.6 : 2.6}
                strokeLinecap="round"
              />
              {c.striped && (
                <path
                  d={d}
                  fill="none"
                  stroke={PIGMENT.cream}
                  strokeWidth={isFocused ? 3.2 : 2.2}
                  strokeDasharray="5 6"
                  strokeLinecap="butt"
                />
              )}

              {/* Left Plug Gold Contact + Pin Label */}
              <rect
                x={startX - 10}
                y={yA - 3}
                width="10"
                height="6"
                rx="1"
                fill={`url(#${uid}-gold)`}
              />
              <text
                x="22"
                y={yA + 3.5}
                style={{
                  fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                  fontSize: '9.5px',
                  fontWeight: isFocused ? 700 : 500,
                  fontVariantNumeric: 'tabular-nums',
                  fill: isFocused
                    ? 'var(--foreground)'
                    : 'var(--muted-foreground)',
                }}
              >
                {c.pinA} · {c.name}
              </text>

              {/* Right Plug Gold Contact + Signal Pair Label */}
              <rect
                x={endX}
                y={yB - 3}
                width="10"
                height="6"
                rx="1"
                fill={`url(#${uid}-gold)`}
              />
              <text
                x={endX + 16}
                y={yB + 3.5}
                style={{
                  fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                  fontSize: '9.5px',
                  fontWeight: isFocused ? 700 : 500,
                  fontVariantNumeric: 'tabular-nums',
                  fill: isFocused
                    ? 'var(--foreground)'
                    : 'var(--muted-foreground)',
                }}
              >
                Pin {c.pinB} · {c.signal}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
