'use client';

import React, { useId } from 'react';
import { cn, type DeviceStatus } from '../lib/utils.js';
import {
  HW_BEVEL,
  HW_STROKE,
  HW_STROKE_SUBTLE,
  HardwareCadDefs,
  SIGNAL_HEX,
  getHardwareCssVars,
  sanitizeSvgId,
} from './hardware-defs.js';
import { Rj45Port } from './rj45-port.js';

export type AccessPointVariant = 'ceiling-disc' | 'outdoor-sector' | 'wall-plate';

export interface AccessPointProps extends React.ComponentProps<'div'> {
  /** Access point hostname (`"ap-living"`, `"ap-courtyard"`). @default "ap-living" */
  name?: string;
  /** Static Wi-Fi standard & MIMO hardware spec (`"Wi-Fi 7 · BE11000"`, `"Wi-Fi 6E · IP67"`). @default "Wi-Fi 7 · 6 GHz" */
  radioSpec?: string;
  /** Physical enclosure archetype (`"ceiling-disc"`, `"outdoor-sector"`, `"wall-plate"`). @default "ceiling-disc" */
  variant?: AccessPointVariant;
  /** Static radio band capability (`"2.4 / 5 / 6 GHz"`). @default "2.4 / 5 / 6 GHz" */
  bands?: string;
  /** Connected PoE switch uplink (`"poe-sw:03"`). */
  uplinkPeer?: string;
  /** Backhaul Ethernet interface rate (`"2.5G"`, `"10G"`). @default "2.5G" */
  uplinkSpeed?: string;
  /** IEEE 802.3 PoE power class (`"af"`, `"at"`, `"bt"`). @default "at" */
  poe?: 'af' | 'at' | 'bt';
  /** Architectural status LED (`"up"`, `"degraded"`, `"down"`, `"planned"`). @default "up" */
  status?: DeviceStatus;
  /** Show 1-line flat shadcn identity & uplink readout strip beneath the SVG. @default true */
  telemetry?: boolean;
  /** Optional custom anodized radome/chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

/**
 * Precision CAD Wireless `<AccessPoint />` — borderless hardware SVG blueprint
 * (matching `<OntModem />` & `<PatchPanel />`, with zero outer HTML card box)
 * rendering orthographic Front Radome + Recessed Rear PoE Backhaul Bay with
 * anodized finish, top bevel highlight, and optional 1-line flat shadcn readout bar.
 */
export function AccessPoint({
  name = 'ap-living',
  radioSpec = 'Wi-Fi 7 · 6 GHz',
  variant = 'ceiling-disc',
  bands = '2.4 / 5 / 6 GHz',
  uplinkPeer,
  uplinkSpeed = '2.5G',
  poe = 'at',
  status = 'up',
  telemetry = true,
  surfaceColor,
  idPrefix,
  className,
  style,
  ...divProps
}: AccessPointProps) {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId, idPrefix);
  const ringColor = status === 'up' ? '#19A9B8' : SIGNAL_HEX[status];
  const poeLabel = poe === 'bt' ? 'PoE++' : poe === 'at' ? 'PoE+' : 'PoE';
  const connected = status !== 'down';

  const rj45Render = Rj45Port.portSpec.renderSvg({
    uid,
    connected,
    flipped: false,
    leftLed: connected ? SIGNAL_HEX[status] : undefined,
    rightLed: connected ? '#f2af54' : undefined,
    signalColor: '#19A9B8',
  });

  return (
    <div
      {...divProps}
      style={getHardwareCssVars(surfaceColor, style)}
      data-access-point-root=""
      className={cn(
        'flex w-full max-w-md flex-col gap-2 font-sans select-none',
        className,
      )}
    >
      {/* Pure Borderless Hardware SVG Blueprint (Front Radome + Recessed Rear PoE Bay) */}
      <svg
        viewBox="0 0 390 128"
        data-access-point=""
        data-variant={variant}
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label={`${name} ${radioSpec} wireless access point`}
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />

        {/* Left Half: Front Orthographic Hardware Enclosure */}
        {variant === 'ceiling-disc' ? (
          <g transform="translate(8, 2)">
            {/* Outer anodized dome + top bevel arc */}
            <circle
              cx="64"
              cy="62"
              r="56"
              fill={`url(#${uid}-chassis)`}
              stroke={HW_STROKE}
              strokeWidth="1.35"
            />
            <path
              d="M 19 30 A 54.5 54.5 0 0 1 109 30"
              fill="none"
              stroke={HW_BEVEL}
              strokeWidth="1.1"
              strokeLinecap="round"
            />
            <circle
              cx="64"
              cy="62"
              r="49"
              fill="none"
              stroke={HW_STROKE_SUBTLE}
              strokeWidth="0.9"
            />
            <circle
              cx="64"
              cy="62"
              r="34"
              fill="none"
              stroke={HW_STROKE_SUBTLE}
              strokeDasharray="2 3"
              strokeWidth="0.8"
            />
            {/* Diffused optical ring light-guide + center alignment pip */}
            <circle
              cx="64"
              cy="62"
              r="16.5"
              fill="none"
              stroke={ringColor}
              strokeOpacity="0.18"
              strokeWidth="4.5"
            />
            <circle
              cx="64"
              cy="62"
              r="16.5"
              fill="none"
              stroke={ringColor}
              strokeWidth="2.1"
            />
            <circle cx="64" cy="62" r="2.2" fill={ringColor} />
            <text
              x="64"
              y="102"
              textAnchor="middle"
              style={{
                fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                fontSize: '7.2px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                fill: 'var(--muted-foreground)',
              }}
            >
              FRONT · RADOME
            </text>
          </g>
        ) : variant === 'outdoor-sector' ? (
          <g transform="translate(12, 0)">
            {/* Dual N-type RF bulkheads + articulated whip antennas */}
            <rect
              x="35"
              y="2"
              width="6"
              height="22"
              rx="3"
              fill={`url(#${uid}-metal)`}
              stroke={HW_STROKE}
              strokeWidth="1"
            />
            <rect
              x="33.5"
              y="21"
              width="9"
              height="5"
              rx="1"
              fill={`url(#${uid}-gold)`}
            />
            <rect
              x="79"
              y="2"
              width="6"
              height="22"
              rx="3"
              fill={`url(#${uid}-metal)`}
              stroke={HW_STROKE}
              strokeWidth="1"
            />
            <rect
              x="77.5"
              y="21"
              width="9"
              height="5"
              rx="1"
              fill={`url(#${uid}-gold)`}
            />
            {/* IP67 weatherproof extruded sector radome + top bevel highlight */}
            <rect
              x="22"
              y="25"
              width="76"
              height="86"
              rx="16"
              fill={`url(#${uid}-chassis)`}
              stroke={HW_STROKE}
              strokeWidth="1.35"
            />
            <line
              x1="36"
              y1="26.5"
              x2="84"
              y2="26.5"
              stroke={HW_BEVEL}
              strokeWidth="1"
              strokeLinecap="round"
            />
            <rect
              x="28"
              y="31"
              width="64"
              height="74"
              rx="12"
              fill="none"
              stroke={HW_STROKE_SUBTLE}
              strokeWidth="0.85"
            />
            {/* Optical link status light-pipe */}
            <rect
              x="46"
              y="46"
              width="28"
              height="3.2"
              rx="1.6"
              fill={ringColor}
            />
            {/* Bottom M20 weatherproof cable compression gland */}
            <rect
              x="53"
              y="111"
              width="14"
              height="11"
              rx="2"
              fill={`url(#${uid}-metal)`}
              stroke={HW_STROKE}
              strokeWidth="1"
            />
            <text
              x="60"
              y="96"
              textAnchor="middle"
              style={{
                fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                fontSize: '7.2px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                fill: 'var(--muted-foreground)',
              }}
            >
              IP67 · SECTOR
            </text>
          </g>
        ) : (
          <g transform="translate(12, 4)">
            {/* Single-gang architectural in-wall hospitality enclosure + top bevel */}
            <rect
              x="22"
              y="6"
              width="76"
              height="104"
              rx="7"
              fill={`url(#${uid}-chassis)`}
              stroke={HW_STROKE}
              strokeWidth="1.35"
            />
            <line
              x1="28"
              y1="7.5"
              x2="92"
              y2="7.5"
              stroke={HW_BEVEL}
              strokeWidth="1"
              strokeLinecap="round"
            />
            <rect
              x="27"
              y="11"
              width="66"
              height="94"
              rx="4.5"
              fill="none"
              stroke={HW_STROKE_SUBTLE}
              strokeWidth="0.85"
            />
            {/* Lower bevel optical status bar */}
            <rect
              x="45"
              y="88"
              width="30"
              height="2.8"
              rx="1.4"
              fill={ringColor}
            />
            {/* Bottom edge 4-port Gigabit LAN pass-through slots */}
            {[31, 46, 61, 76].map((px, i) => (
              <rect
                key={px}
                x={px}
                y="110"
                width="12"
                height="5.5"
                rx="1"
                fill="#121317"
                stroke={i === 3 ? '#f2af54' : HW_STROKE}
                strokeWidth="0.9"
              />
            ))}
            <text
              x="60"
              y="54"
              textAnchor="middle"
              style={{
                fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                fontSize: '7.2px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                fill: 'var(--muted-foreground)',
              }}
            >
              IN-WALL · 4P
            </text>
          </g>
        )}

        {/* Vertical CAD Projection Seam */}
        <line
          x1="146"
          y1="10"
          x2="146"
          y2="118"
          stroke="var(--border)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />

        {/* Right Half: Recessed Rear Backhaul & Silkscreen Specification Plate */}
        <g transform="translate(160, 8)">
          <rect
            x="0"
            y="0"
            width="224"
            height="112"
            rx="9"
            fill={`url(#${uid}-chassis)`}
            stroke={HW_STROKE}
            strokeWidth="1.3"
          />
          {/* Top 1px anodized bevel highlight + bottom inner shadow */}
          <line
            x1="8"
            y1="1.5"
            x2="216"
            y2="1.5"
            stroke={HW_BEVEL}
            strokeWidth="1"
          />
          <line
            x1="8"
            y1="110.5"
            x2="216"
            y2="110.5"
            stroke="#000000"
            strokeOpacity="0.22"
            strokeWidth="1.1"
          />

          {/* Recessed cable pocket cavity */}
          <rect
            x="10"
            y="26"
            width="66"
            height="74"
            rx="6"
            fill={`url(#${uid}-recess)`}
            stroke={HW_STROKE_SUBTLE}
            strokeWidth="1"
          />
          <text
            x="43"
            y="18"
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '7.2px',
              fontWeight: 700,
              letterSpacing: '0.05em',
              fill: 'var(--muted-foreground)',
            }}
          >
            REAR BAY
          </text>

          {/* Mounted Precision CAD Shielded PoE RJ45 Jack */}
          <g transform="translate(17, 34) scale(0.84)">{rj45Render}</g>

          {/* Reset pinhole + Silkscreen label */}
          <circle
            cx="43"
            cy="89"
            r="2.1"
            fill="#09090b"
            stroke={HW_STROKE}
            strokeWidth="0.8"
          />
          <text
            x="51"
            y="91.5"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '6.8px',
              fill: 'var(--muted-foreground)',
            }}
          >
            RST
          </text>

          {/* Laser-Etched Hardware Spec Plate (Static Architectural Facts Only) */}
          <text
            x="88"
            y="24"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '7.5px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              fill: 'var(--muted-foreground)',
            }}
          >
            MARROW WIRELESS
          </text>
          <text
            x="88"
            y="40"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '10.5px',
              fontWeight: 700,
              fill: 'var(--foreground)',
            }}
          >
            {radioSpec}
          </text>
          <text
            x="88"
            y="56"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '8.5px',
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--muted-foreground)',
            }}
          >
            {bands}
          </text>
          <line
            x1="88"
            y1="66"
            x2="208"
            y2="66"
            stroke={HW_STROKE_SUBTLE}
            strokeWidth="0.9"
          />
          <text
            x="88"
            y="81"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '9px',
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--foreground)',
            }}
          >
            MAIN · {uplinkSpeed} {poeLabel}
          </text>
          <text
            x="88"
            y="95"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '8.2px',
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--muted-foreground)',
            }}
          >
            {variant === 'wall-plate'
              ? '4× 1G LAN + PoE OUT'
              : poe === 'bt'
                ? 'IEEE 802.3bt Type 3'
                : 'IEEE 802.3at Type 2'}
          </text>
        </g>
      </svg>

      {/* Sibling Flat shadcn Readout Strip (Matches <OntModem /> & <PatchPanel />) */}
      {telemetry && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 font-mono text-xs tabular-nums text-card-foreground">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: SIGNAL_HEX[status] }}
            />
            <span className="whitespace-nowrap font-semibold text-foreground">
              {name}
            </span>
            <span className="truncate text-muted-foreground">{radioSpec}</span>
          </div>

          <span className="whitespace-nowrap text-muted-foreground">
            {uplinkPeer ? `← ${uplinkPeer}` : `${uplinkSpeed} ${poeLabel}`}
          </span>
        </div>
      )}
    </div>
  );
}
