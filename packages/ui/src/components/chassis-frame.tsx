'use client';

import React, { useContext, useId } from 'react';
import { cn, type DeviceStatus } from '../lib/utils.js';
import {
  CAD,
  EiaRackEarSvg,
  HW_BEVEL,
  HW_STROKE,
  HW_STROKE_SUBTLE,
  HardwareCadDefs,
  RackCabinetSlotContext,
  SIGNAL_HEX,
  flattenElementChildren,
  getHardwareCssVars,
  getRackVerticalMetrics,
  sanitizeSvgId,
  type HardwareFace,
  type HardwareFormFactor,
  type RackUnitHeight,
} from './hardware-defs.js';
import { ChassisMountSlotContext } from './port-cassette.js';

export interface BayMeasureContext {
  formFactor: HardwareFormFactor;
  u: RackUnitHeight;
  bezelHeight: number;
  bodyWidth: number;
  face: HardwareFace;
}

export interface HardwareBaySpec<P = unknown> {
  kind: string;
  measure: (
    props: P,
    ctx: BayMeasureContext,
  ) => { width: number; height: number };
}

export interface BaseBayPositionProps {
  /** Explicit horizontal X offset from the left inner chassis wall (overrides auto-flow cursor). */
  x?: number;
  /** Auto-flow packing side inside `<ChassisFrame />`. @default "left" */
  align?: 'left' | 'right';
}

/* -------------------------------------------------------------------------- */
/* Interior SVG <g> Bays                                                      */
/* -------------------------------------------------------------------------- */

export interface ChassisBayProps extends BaseBayPositionProps {
  /** Bay width in CAD SVG units (`u`). @default 120 */
  width?: number;
  /** Optional silkscreen bay label (`"SLOT 1"`, `"MGMT"`). */
  label?: string;
  /** Draw machined `1px` vertical bay seam divider. @default true */
  seam?: boolean;
  children?: React.ReactNode;
  className?: string;
}

function ChassisBayBase({
  width = 120,
  label,
  seam = true,
  children,
  className,
}: ChassisBayProps) {
  const slot = useContext(ChassisMountSlotContext);
  const uid = slot?.uid ?? 'mw-bay';
  const x = slot?.x ?? 0;
  const y = slot?.y ?? 2;
  const h = slot?.bezelHeight ?? 92;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      data-chassis-bay=""
      className={cn(className)}
    >
      <rect
        x="0"
        y="5"
        width={width}
        height={h - 10}
        rx="3"
        fill={`url(#${uid}-recess)`}
        stroke={HW_STROKE_SUBTLE}
        strokeWidth="0.9"
      />
      {seam && (
        <line
          x1={width + 3}
          y1="6"
          x2={width + 3}
          y2={h - 6}
          stroke={HW_STROKE_SUBTLE}
          strokeWidth="1"
        />
      )}
      {label && (
        <text
          x="7"
          y="15"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '7.8px',
            fontWeight: 600,
            letterSpacing: '0.04em',
            fill: 'var(--muted-foreground)',
          }}
        >
          {label}
        </text>
      )}
      {children}
    </g>
  );
}

export const ChassisBay = Object.assign(ChassisBayBase, {
  baySpec: {
    kind: 'chassis-bay',
    measure: (props: ChassisBayProps, ctx: BayMeasureContext) => ({
      width: props.width ?? 120,
      height: ctx.bezelHeight - 10,
    }),
  } satisfies HardwareBaySpec<ChassisBayProps>,
});

export interface LcmScreenBayProps extends BaseBayPositionProps {
  /** Chassis screen display mode (`"poe"`, `"routing"`, `"ha"`, `"system"`). @default "routing" */
  mode?: 'poe' | 'routing' | 'throughput' | 'ha' | 'system';
  /** Primary static hardware/identity stamp (`"400W"`, `"AS65010"`, `"ACTIVE"`, `"10G / 25G"`). */
  primaryMetric?: string;
  /** Secondary hardware spec line (`"PoE++ · 16P"`, `"BGP · CORE"`). */
  secondaryMetric?: string;
  /** Architectural status signal dot. @default "up" */
  status?: DeviceStatus;
  /** Bay width in CAD units (`76` square `1U` touchscreen or `116` widescreen). @default 84 */
  width?: number;
  className?: string;
}

function LcmScreenBayBase({
  mode = 'routing',
  primaryMetric,
  secondaryMetric,
  status = 'up',
  width = 84,
  className,
}: LcmScreenBayProps) {
  const slot = useContext(ChassisMountSlotContext);
  const uid = slot?.uid ?? 'mw-lcm';
  const x = slot?.x ?? 0;
  const bezelH = slot?.bezelHeight ?? 92;
  const screenH = Math.min(72, bezelH - 16);
  const y = (slot?.y ?? 2) + (bezelH - screenH) / 2;

  const modeLabel = mode === 'throughput' ? 'ROUTING' : mode.toUpperCase();
  const defaultPrimary =
    mode === 'poe'
      ? '400W'
      : mode === 'ha'
        ? 'ACTIVE'
        : mode === 'system'
          ? 'RAID / ZFS'
          : '10G / 25G';
  const defaultSecondary =
    mode === 'poe'
      ? 'PoE++ BUDGET'
      : mode === 'ha'
        ? 'HA · VRRP'
        : mode === 'system'
          ? 'STORAGE ARRAY'
          : 'L2 / L3 FABRIC';

  return (
    <g
      transform={`translate(${x}, ${y})`}
      data-lcm-bay=""
      className={cn(className)}
    >
      {/* Chamfered anodized aluminum glass bezel */}
      <rect
        x="0"
        y="0"
        width={width}
        height={screenH}
        rx="5"
        fill="#141418"
        stroke={HW_STROKE}
        strokeWidth="1.2"
      />
      {/* Flush OLED glass screen */}
      <rect
        x="3.5"
        y="3.5"
        width={width - 7}
        height={screenH - 7}
        rx="3.2"
        fill={`url(#${uid}-oled)`}
        stroke="#222630"
        strokeWidth="0.8"
      />
      {/* Top status header dot + mode tag */}
      <circle cx="11" cy="12" r="2.3" fill={SIGNAL_HEX[status]} />
      <text
        x="17"
        y="14.5"
        style={{
          fontFamily: 'var(--font-mono, ui-monospace, monospace)',
          fontSize: '7.2px',
          fontWeight: 600,
          letterSpacing: '0.05em',
          fill: '#9ca3af',
        }}
      >
        {modeLabel}
      </text>

      {/* Primary tabular OLED metric */}
      <text
        x="10"
        y={screenH / 2 + 5}
        style={{
          fontFamily: 'var(--font-mono, ui-monospace, monospace)',
          fontSize: width >= 96 ? '15px' : '13.5px',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          fill: '#f4f4f5',
        }}
      >
        {primaryMetric ?? defaultPrimary}
      </text>

      {/* Secondary telemetry footer + micro spark bar */}
      <text
        x="10"
        y={screenH - 10}
        style={{
          fontFamily: 'var(--font-mono, ui-monospace, monospace)',
          fontSize: '7px',
          fontVariantNumeric: 'tabular-nums',
          fill: '#19A9B8',
        }}
      >
        {secondaryMetric ?? defaultSecondary}
      </text>
    </g>
  );
}

export const LcmScreenBay = Object.assign(LcmScreenBayBase, {
  baySpec: {
    kind: 'lcm-screen',
    measure: (props: LcmScreenBayProps) => ({
      width: props.width ?? 84,
      height: 72,
    }),
  } satisfies HardwareBaySpec<LcmScreenBayProps>,
});

export interface LedIndicatorItem {
  label: string;
  state: 'ok' | 'active' | 'warn' | 'fault' | 'off';
}

export interface StatusLedClusterProps extends BaseBayPositionProps {
  /** Silkscreened vendor or series stamp (`"MARROW"`, `"ARISTA"`). */
  vendorLabel?: string;
  /** Silkscreened hardware SKU (`"SW-48P-TOR"`, `"DCS-7050"`). */
  modelLabel?: string;
  /** System light-pipe indicators (`SYS`, `PSU`, `PoE`, `HA`). */
  leds?: readonly LedIndicatorItem[];
  /** Bay width in CAD units. @default 68 */
  width?: number;
  className?: string;
}

const LED_STATE_HEX: Record<LedIndicatorItem['state'], string | undefined> = {
  ok: '#4cbc64',
  active: '#19A9B8',
  warn: '#f2af54',
  fault: '#fc7145',
  off: undefined,
};

function StatusLedClusterBase({
  vendorLabel,
  modelLabel,
  leds = [
    { label: 'SYS', state: 'ok' },
    { label: 'PSU', state: 'ok' },
    { label: 'LNK', state: 'active' },
  ],
  width = 68,
  className,
}: StatusLedClusterProps) {
  const slot = useContext(ChassisMountSlotContext);
  const x = slot?.x ?? 0;
  const bezelH = slot?.bezelHeight ?? 92;
  const y = slot?.y ?? 2;
  const hasBrand = Boolean(vendorLabel || modelLabel);
  const startLedY = hasBrand ? 36 : 16;
  const stepY = Math.min(15, (bezelH - startLedY - 8) / Math.max(1, leds.length));

  return (
    <g
      transform={`translate(${x}, ${y})`}
      data-led-cluster=""
      className={cn(className)}
    >
      {vendorLabel && (
        <text
          x="2"
          y="15"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '7.5px',
            fontWeight: 600,
            letterSpacing: '0.06em',
            fill: 'var(--muted-foreground)',
          }}
        >
          {vendorLabel}
        </text>
      )}
      {modelLabel && (
        <text
          x="2"
          y={vendorLabel ? 25.5 : 17}
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '9.2px',
            fontWeight: 700,
            letterSpacing: '0.02em',
            fill: 'var(--foreground)',
          }}
        >
          {modelLabel}
        </text>
      )}

      {leds.slice(0, 4).map((led, idx) => {
        const ly = startLedY + idx * stepY;
        const fill = LED_STATE_HEX[led.state];
        return (
          <g key={led.label} transform={`translate(2, ${ly})`}>
            <rect
              x="0"
              y="0"
              width="8"
              height="4.6"
              rx="1.2"
              fill={fill ?? '#1b1b22'}
              stroke="#09090b"
              strokeWidth="0.8"
            />
            {fill && (
              <rect
                x="1.2"
                y="0.8"
                width="5.6"
                height="1.1"
                rx="0.5"
                fill="#ffffff"
                fillOpacity="0.45"
              />
            )}
            <text
              x="12.5"
              y="4.4"
              style={{
                fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                fontSize: '7.4px',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
                fill: 'var(--muted-foreground)',
              }}
            >
              {led.label}
            </text>
          </g>
        );
      })}

      {/* Right hairline partition */}
      <line
        x1={width - 2}
        y1="10"
        x2={width - 2}
        y2={bezelH - 10}
        stroke={HW_STROKE_SUBTLE}
        strokeWidth="0.9"
      />
    </g>
  );
}

export const StatusLedCluster = Object.assign(StatusLedClusterBase, {
  baySpec: {
    kind: 'led-cluster',
    measure: (props: StatusLedClusterProps) => ({
      width: props.width ?? 68,
      height: 76,
    }),
  } satisfies HardwareBaySpec<StatusLedClusterProps>,
});

export interface VentGrilleBayProps extends BaseBayPositionProps {
  /** Airflow mesh width in CAD units. @default 160 */
  width?: number;
  /** Optional height override (defaults to fitting parent U bezel). */
  height?: number;
  /** Number of fan tray partitions rendered behind the perforated grille. @default 2 */
  fans?: 0 | 1 | 2 | 3 | 4;
  className?: string;
}

function VentGrilleBayBase({
  width = 160,
  height,
  fans = 2,
  className,
}: VentGrilleBayProps) {
  const slot = useContext(ChassisMountSlotContext);
  const uid = slot?.uid ?? 'mw-vent';
  const x = slot?.x ?? 0;
  const bezelH = slot?.bezelHeight ?? 92;
  const grilleH = height ?? bezelH - 18;
  const y = (slot?.y ?? 2) + (bezelH - grilleH) / 2;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      data-vent-grille=""
      className={cn(className)}
    >
      {/* Machined airflow aperture bezel */}
      <rect
        x="0"
        y="0"
        width={width}
        height={grilleH}
        rx="3.5"
        fill="#0b0b0e"
        stroke={HW_STROKE}
        strokeWidth="1.1"
      />
      {/* Pattern-backed hex perforated mesh (1 <rect> = zero DOM bloat) */}
      <rect
        x="3"
        y="3"
        width={Math.max(8, width - 6)}
        height={Math.max(8, grilleH - 6)}
        rx="2"
        fill={`url(#${uid}-vent)`}
      />
      {/* Hot-swap fan module pull-rings / partitions */}
      {fans > 0 &&
        Array.from({ length: fans }).map((_, idx) => {
          const segW = width / fans;
          const cx = idx * segW + segW / 2;
          return (
            <g key={idx}>
              {idx > 0 && (
                <line
                  x1={idx * segW}
                  y1="2"
                  x2={idx * segW}
                  y2={grilleH - 2}
                  stroke={HW_STROKE}
                  strokeWidth="1.2"
                />
              )}
              <circle
                cx={cx}
                cy={grilleH / 2}
                r={Math.min(18, grilleH / 2 - 7)}
                fill="none"
                stroke="#09090b"
                strokeOpacity="0.65"
                strokeWidth="1.4"
              />
              <rect
                x={idx * segW + 6}
                y={grilleH - 9}
                width="14"
                height="4"
                rx="1.2"
                fill="#19A9B8"
                fillOpacity="0.85"
              />
            </g>
          );
        })}
    </g>
  );
}

export const VentGrilleBay = Object.assign(VentGrilleBayBase, {
  baySpec: {
    kind: 'vent-grille',
    measure: (props: VentGrilleBayProps, ctx: BayMeasureContext) => ({
      width: props.width ?? 160,
      height: props.height ?? ctx.bezelHeight - 18,
    }),
  } satisfies HardwareBaySpec<VentGrilleBayProps>,
});

export interface PsuModuleBayProps extends BaseBayPositionProps {
  /** PSU bay index (`1` or `2`). @default 1 */
  index?: number;
  /** Operational health state. @default "ok" */
  status?: 'ok' | 'warn' | 'fault' | 'offline';
  /** Power inlet receptacle type (`"c14"` AC or `"dc-terminal"` -48V DC). @default "c14" */
  inlet?: 'c14' | 'dc-terminal';
  /** Silkscreen wattage rating (`"550W"`, `"1100W"`). @default "550W" */
  watts?: string;
  /** Bay width in CAD units. @default 184 */
  width?: number;
  className?: string;
}

function PsuModuleBayBase({
  index = 1,
  status = 'ok',
  inlet = 'c14',
  watts = '550W',
  width = 184,
  className,
}: PsuModuleBayProps) {
  const slot = useContext(ChassisMountSlotContext);
  const uid = slot?.uid ?? 'mw-psu';
  const x = slot?.x ?? 0;
  const bezelH = slot?.bezelHeight ?? 92;
  const psuH = Math.min(76, bezelH - 14);
  const y = (slot?.y ?? 2) + (bezelH - psuH) / 2;

  const ledColor =
    status === 'ok'
      ? '#4cbc64'
      : status === 'warn'
        ? '#f2af54'
        : status === 'fault'
          ? '#fc7145'
          : undefined;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      data-psu-bay=""
      className={cn(className)}
    >
      {/* Hot-swap PSU sled metal cassette */}
      <rect
        x="0"
        y="0"
        width={width}
        height={psuH}
        rx="3.5"
        fill={`url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1.2"
      />
      {/* Left orange/saffron spring release latch tab */}
      <rect
        x="5"
        y={psuH / 2 - 12}
        width="7"
        height="24"
        rx="1.8"
        fill={status === 'fault' ? '#fc7145' : '#f2af54'}
        stroke="#09090b"
        strokeWidth="0.85"
      />

      {/* 40mm blower fan grille aperture */}
      <rect
        x="17"
        y="8"
        width="54"
        height={psuH - 16}
        rx="2.5"
        fill="#09090b"
        stroke="#27272f"
        strokeWidth="0.9"
      />
      <rect
        x="19"
        y="10"
        width="50"
        height={psuH - 20}
        rx="1.8"
        fill={`url(#${uid}-vent)`}
      />
      <circle
        cx="44"
        cy={psuH / 2}
        r={Math.min(18, (psuH - 24) / 2)}
        fill="none"
        stroke="#18181f"
        strokeWidth="1.5"
      />

      {/* Center extruded pull handle */}
      <rect
        x="77"
        y={psuH / 2 - 6}
        width="36"
        height="12"
        rx="3"
        fill="#16161c"
        stroke={HW_STROKE}
        strokeWidth="1.1"
      />

      {/* PSU status LED + silkscreen label */}
      <circle
        cx="83"
        cy="13"
        r="2.6"
        fill={ledColor ?? '#1c1c22'}
        stroke="#09090b"
        strokeWidth="0.7"
      />
      <text
        x="90"
        y="15.5"
        style={{
          fontFamily: 'var(--font-mono, ui-monospace, monospace)',
          fontSize: '7.5px',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          fill: 'var(--foreground)',
        }}
      >
        PSU{index} · {watts}
      </text>

      {/* Right IEC 60320 C14 3-blade AC inlet or -48V DC screw terminal */}
      {inlet === 'c14' ? (
        <g transform={`translate(${width - 56}, ${(psuH - 34) / 2})`}>
          <polygon
            points="8,2 40,2 48,10 48,32 0,32 0,10"
            fill={`url(#${uid}-bore)`}
            stroke="#09090b"
            strokeWidth="1.2"
          />
          {/* Top Earth + Left Neutral + Right Line brass blades */}
          <rect x="22.2" y="6.5" width="3.6" height="9" rx="0.8" fill={`url(#${uid}-gold)`} />
          <rect x="11" y="17.5" width="3.6" height="9.5" rx="0.8" fill={`url(#${uid}-gold)`} />
          <rect x="33.4" y="17.5" width="3.6" height="9.5" rx="0.8" fill={`url(#${uid}-gold)`} />
        </g>
      ) : (
        <g transform={`translate(${width - 56}, ${(psuH - 28) / 2})`}>
          <rect
            x="0"
            y="0"
            width="48"
            height="28"
            rx="2.5"
            fill="#14261c"
            stroke="#09090b"
            strokeWidth="1.1"
          />
          {[10, 24, 38].map((sx) => (
            <circle
              key={sx}
              cx={sx}
              cy="14"
              r="4.2"
              fill={`url(#${uid}-metal)`}
              stroke="#09090b"
              strokeWidth="0.8"
            />
          ))}
        </g>
      )}
    </g>
  );
}

export const PsuModuleBay = Object.assign(PsuModuleBayBase, {
  baySpec: {
    kind: 'psu-module',
    measure: (props: PsuModuleBayProps) => ({
      width: props.width ?? 184,
      height: 76,
    }),
  } satisfies HardwareBaySpec<PsuModuleBayProps>,
});

export interface PcieBracketBayProps extends BaseBayPositionProps {
  /** Number of PCIe / OCP riser slots. @default 2 */
  slots?: 1 | 2 | 3 | 4;
  /** Bracket profile (`"fh"` full-height, `"lp"` low-profile, `"ocp"` OCP 3.0 NIC). @default "lp" */
  profile?: 'fh' | 'lp' | 'ocp';
  /** Bay width override. */
  width?: number;
  className?: string;
}

function PcieBracketBayBase({
  slots = 2,
  profile = 'lp',
  width,
  className,
}: PcieBracketBayProps) {
  const slot = useContext(ChassisMountSlotContext);
  const uid = slot?.uid ?? 'mw-pcie';
  const x = slot?.x ?? 0;
  const bezelH = slot?.bezelHeight ?? 92;
  const totalW = width ?? (profile === 'fh' ? 148 : 112);
  const bayH = bezelH - 18;
  const y = (slot?.y ?? 2) + 9;
  const slotH = (bayH - (slots - 1) * 4) / slots;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      data-pcie-bay=""
      className={cn(className)}
    >
      {Array.from({ length: slots }).map((_, idx) => {
        const sy = idx * (slotH + 4);
        return (
          <g key={idx} transform={`translate(0, ${sy})`}>
            <rect
              x="0"
              y="0"
              width={totalW}
              height={slotH}
              rx="2.2"
              fill={`url(#${uid}-metal)`}
              stroke={HW_STROKE}
              strokeWidth="1"
            />
            <rect
              x="12"
              y="3.5"
              width={Math.max(16, totalW - 28)}
              height={Math.max(6, slotH - 7)}
              rx="1.2"
              fill={`url(#${uid}-vent)`}
            />
            <circle
              cx="5.5"
              cy={slotH / 2}
              r="2.4"
              fill="#1f1f25"
              stroke="#09090b"
              strokeWidth="0.7"
            />
          </g>
        );
      })}
    </g>
  );
}

export const PcieBracketBay = Object.assign(PcieBracketBayBase, {
  baySpec: {
    kind: 'pcie-bracket',
    measure: (props: PcieBracketBayProps, ctx: BayMeasureContext) => ({
      width: props.width ?? (props.profile === 'fh' ? 148 : 112),
      height: ctx.bezelHeight - 18,
    }),
  } satisfies HardwareBaySpec<PcieBracketBayProps>,
});

/* -------------------------------------------------------------------------- */
/* Universal <ChassisFrame /> (5 Form Factors + Auto-Flow SVG Bay Cursor)     */
/* -------------------------------------------------------------------------- */

export interface ChassisFrameProps extends React.ComponentProps<'div'> {
  /**
   * Physical enclosure form factor:
   * - `"rack-19in"`: Standard `19"` EIA-310 (`1024u` body + `2×48u` ears = `1120u`; or `span="half"` `504u` body).
   * - `"rack-10in"`: Homelab `10"` mini-rack (`512u` body + `2×48u` ears = `608u`).
   * - `"desktop"`: Earless chamfered desktop/wall-mount appliance (`384u | 512u | 680u`).
   * - `"din-rail"`: Portrait industrial DIN-rail enclosure (`168u | 224u | 280u × 336u` + rear `TS35` latch).
   * - `"modular-slot"`: Frameless hot-swap line-card / supervisor sled (`480u × 84u`).
   * @default "rack-19in"
   */
  formFactor?: HardwareFormFactor;
  /** Width span for `rack-19in` (`"full"` `1024u` or `"half"` `504u` twin-shelf appliance). @default "full" */
  span?: 'full' | 'half';
  /** Linear rack height (`1U=96u`, `2U=192u`, `3U=288u`, `4U=384u`). @default 1 */
  u?: RackUnitHeight;
  /** Front I/O view or rear PSU/airflow/DIN-latch view. @default "front" */
  face?: HardwareFace;
  /** Width tier for `formFactor="desktop"`. @default "standard" */
  desktopSize?: 'compact' | 'standard' | 'wide';
  /** Width tier for `formFactor="din-rail"`. @default "standard" */
  dinWidth?: 'slim' | 'standard' | 'wide';
  /** Render passive extruded top heatsink fins on fanless `desktop` appliances. @default false */
  finned?: boolean;
  /** Render `#10-32` Torx mounting screws inside EIA-310 rack ear slots. @default true */
  mounted?: boolean;
  /** Silkscreen hardware model identifier (`"SW-48P-TOR"`, `"FW-DESKTOP"`). */
  modelLabel?: string;
  /** Optional silkscreen asset / U-slot tag on the right bezel edge. */
  assetTag?: string;
  /** Horizontal gap between auto-flowed interior bays in CAD units. @default 10 */
  gap?: number;
  /** Left/right inner chassis wall margin in CAD units. @default 14 */
  paddingX?: number;
  /** Optional 1-line monochrome telemetry strip rendered beneath the SVG frame. */
  telemetryBar?: React.ReactNode;
  /** Optional custom anodized chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Optional deterministic SVG `<defs>` ID prefix. */
  idPrefix?: string;
}

function extractBaySpec(
  el: React.ReactElement,
): HardwareBaySpec<Record<string, unknown>> | undefined {
  const t = el.type as unknown as {
    baySpec?: HardwareBaySpec<Record<string, unknown>>;
  };
  return t?.baySpec;
}

/** Resolve total SVG `viewBox` and inner usable body coordinates for all 5 canonical form factors. */
export function resolveChassisEnvelope({
  formFactor = 'rack-19in',
  span = 'full',
  halfSide = 'left',
  u = 1,
  desktopSize = 'standard',
  dinWidth = 'standard',
  finned = false,
}: Pick<
  ChassisFrameProps,
  'formFactor' | 'span' | 'u' | 'desktopSize' | 'dinWidth' | 'finned'
> & { halfSide?: 'left' | 'right' }) {
  if (formFactor === 'rack-19in') {
    const isHalf = span === 'half';
    const bodyW = isHalf
      ? CAD.bodyWidth['rack-19in-half']
      : CAD.bodyWidth['rack-19in'];
    const hasLeftEar = !isHalf || halfSide === 'left';
    const hasRightEar = !isHalf || halfSide === 'right';
    const earLeft = hasLeftEar ? CAD.earWidth : 0;
    const earRight = hasRightEar ? CAD.earWidth : 0;
    const { slotHeight, bezelY, bezelHeight } = getRackVerticalMetrics(u);
    return {
      totalW: earLeft + bodyW + earRight,
      totalH: slotHeight,
      bodyX: earLeft,
      bodyY: bezelY,
      bodyW,
      bezelHeight,
      hasLeftEar,
      hasRightEar,
    };
  }

  if (formFactor === 'rack-10in') {
    const bodyW = CAD.bodyWidth['rack-10in']; // 512u
    const { slotHeight, bezelY, bezelHeight } = getRackVerticalMetrics(u);
    return {
      totalW: CAD.earWidth * 2 + bodyW, // 608u
      totalH: slotHeight,
      bodyX: CAD.earWidth,
      bodyY: bezelY,
      bodyW,
      bezelHeight,
      hasLeftEar: true,
      hasRightEar: true,
    };
  }

  if (formFactor === 'desktop') {
    const bodyW =
      desktopSize === 'compact'
        ? CAD.bodyWidth['desktop-compact']
        : desktopSize === 'wide'
          ? CAD.bodyWidth['desktop-wide']
          : CAD.bodyWidth['desktop-standard'];
    const finH = finned ? 8 : 0;
    const feetH = 6;
    const bezelHeight = 86;
    return {
      totalW: bodyW,
      totalH: finH + bezelHeight + feetH,
      bodyX: 0,
      bodyY: finH,
      bodyW,
      bezelHeight,
      hasLeftEar: false,
      hasRightEar: false,
      finH,
      feetH,
    };
  }

  if (formFactor === 'din-rail') {
    const bodyW =
      dinWidth === 'slim'
        ? CAD.bodyWidth['din-rail-slim']
        : dinWidth === 'wide'
          ? CAD.bodyWidth['din-rail-wide']
          : CAD.bodyWidth['din-rail-standard'];
    const totalH = CAD.dinRailHeight; // 336u portrait
    return {
      totalW: bodyW,
      totalH,
      bodyX: 0,
      bodyY: 10,
      bodyW,
      bezelHeight: totalH - 24,
      hasLeftEar: false,
      hasRightEar: false,
    };
  }

  // 'modular-slot'
  const bodyW = CAD.bodyWidth['modular-slot'];
  const bezelHeight = 84;
  return {
    totalW: bodyW,
    totalH: 88,
    bodyX: 0,
    bodyY: 2,
    bodyW,
    bezelHeight,
    hasLeftEar: false,
    hasRightEar: false,
  };
}

/**
 * Universal Hardware Enclosure (`<ChassisFrame />`) — renders any of the 5 canonical
 * network hardware form factors (`rack-19in` full/half, `rack-10in`, `desktop`,
 * `din-rail`, `modular-slot`) on `front` or `back` face and auto-packs interior SVG bays.
 */
export function ChassisFrame({
  formFactor = 'rack-19in',
  span = 'full',
  u = 1,
  face = 'front',
  desktopSize = 'standard',
  dinWidth = 'standard',
  finned = false,
  mounted = true,
  modelLabel,
  assetTag,
  gap = 10,
  paddingX = 14,
  telemetryBar,
  surfaceColor,
  idPrefix,
  children,
  className,
  style,
  ...divProps
}: ChassisFrameProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const rawId = useId();
  const localUid = sanitizeSvgId(rawId, idPrefix);
  const uid = rackSlot && !surfaceColor ? rackSlot.uid : localUid;
  const effFace = rackSlot ? rackSlot.activeFace : face;
  const effSpan =
    rackSlot && (rackSlot.slot === 'left' || rackSlot.slot === 'right')
      ? 'half'
      : span;
  const halfSide = rackSlot?.slot === 'right' ? 'right' : 'left';
  const env = resolveChassisEnvelope({
    formFactor,
    span: effSpan,
    halfSide,
    u,
    desktopSize,
    dinWidth,
    finned,
  });

  const childList = flattenElementChildren<Record<string, unknown>>(children);

  const measureCtx: BayMeasureContext = {
    formFactor,
    u,
    bezelHeight: env.bezelHeight,
    bodyWidth: env.bodyW,
    face: effFace,
  };

  // Auto-flow bay packing engine (left cursor, right cursor, explicit `x`, or portrait DIN vertical stack)
  let leftCursor = env.bodyX + paddingX;
  let rightCursor = env.bodyX + env.bodyW - paddingX;
  let dinTopCursor = env.bodyY + 34;

  const positionedChildren = childList.map((child, idx) => {
    const spec = extractBaySpec(child);
    const props = child.props as BaseBayPositionProps & Record<string, unknown>;
    const measured = spec
      ? spec.measure(props, measureCtx)
      : { width: 100, height: env.bezelHeight - 12 };

    if (formFactor === 'din-rail') {
      const slotX =
        props.x !== undefined
          ? env.bodyX + props.x
          : env.bodyX + Math.max(8, (env.bodyW - measured.width) / 2);
      const slotY = dinTopCursor;
      const slotH = Math.min(measured.height + 8, env.bezelHeight - 48);
      dinTopCursor += slotH + gap;
      return { child, key: child.key ?? idx, x: slotX, y: slotY, bezelHeight: slotH };
    }

    let slotX: number;
    if (props.x !== undefined) {
      slotX = env.bodyX + props.x;
    } else if (props.align === 'right') {
      rightCursor -= measured.width;
      slotX = rightCursor;
      rightCursor -= gap;
    } else {
      slotX = leftCursor;
      leftCursor += measured.width + gap;
    }

    return {
      child,
      key: child.key ?? idx,
      x: slotX,
      y: env.bodyY,
      bezelHeight: env.bezelHeight,
    };
  });

  const isPortraitDin = formFactor === 'din-rail';

  const interiorSvgNodes = (
    <>
      {/* Rack-19in & Rack-10in Folded EIA-310 Mounting Ears */}
      {env.hasLeftEar && (
        <EiaRackEarSvg uid={uid} x={0} u={u} mounted={mounted} />
      )}
      {env.hasRightEar && (
        <EiaRackEarSvg
          uid={uid}
          x={env.totalW - CAD.earWidth}
          u={u}
          mounted={mounted}
        />
      )}

      {/* Desktop Optional Extruded Heatsink Fin Crown & Elastomer Feet */}
      {formFactor === 'desktop' && (
        <g>
          {finned && (
            <rect
              x="14"
              y="0.5"
              width={env.bodyW - 28}
              height="7.5"
              rx="1.5"
              fill={`url(#${uid}-fins)`}
              stroke="#09090b"
              strokeWidth="0.8"
            />
          )}
          <rect
            x="24"
            y={env.bodyY + env.bezelHeight}
            width="34"
            height="5.5"
            rx="2"
            fill="#141418"
          />
          <rect
            x={env.bodyW - 58}
            y={env.bodyY + env.bezelHeight}
            width="34"
            height="5.5"
            rx="2"
            fill="#141418"
          />
        </g>
      )}

      {/* DIN-Rail Top 6-Pin Phoenix DC/Alarm Screw-Terminal Header + Bottom Spring Release Latch */}
      {formFactor === 'din-rail' && (
        <g>
          <rect
            x={env.bodyW / 2 - 46}
            y="1"
            width="92"
            height="11"
            rx="2"
            fill="#173224"
            stroke="#09090b"
            strokeWidth="1"
          />
          {[0, 1, 2, 3, 4, 5].map((pin) => (
            <circle
              key={pin}
              cx={env.bodyW / 2 - 36 + pin * 14.4}
              cy="6.2"
              r="2.6"
              fill={`url(#${uid}-metal)`}
              stroke="#09090b"
              strokeWidth="0.7"
            />
          ))}
          <path
            d={`M${env.bodyW / 2 - 18} ${env.bodyY + env.bezelHeight}H${env.bodyW / 2 + 18}V${env.totalH - 3}A3 3 0 0 1 ${env.bodyW / 2 + 15} ${env.totalH}H${env.bodyW / 2 - 15}A3 3 0 0 1 ${env.bodyW / 2 - 18} ${env.totalH - 3}Z`}
            fill="#c93b2b"
            stroke="#09090b"
            strokeWidth="1"
          />
          <rect
            x={env.bodyW / 2 - 9}
            y={env.totalH - 8.5}
            width="18"
            height="4"
            rx="1.5"
            fill="var(--background)"
          />
        </g>
      )}

      {/* Main Powder-Coated / Anodized Chassis Faceplate Body */}
      <rect
        x={env.bodyX}
        y={env.bodyY}
        width={env.bodyW}
        height={env.bezelHeight}
        rx={formFactor === 'desktop' ? 6 : formFactor === 'din-rail' ? 4.5 : 2.5}
        fill={`url(#${uid}-chassis)`}
        stroke={HW_STROKE}
        strokeWidth="1.35"
      />
      <line
        x1={env.bodyX + 3}
        y1={env.bodyY + 1.5}
        x2={env.bodyX + env.bodyW - 3}
        y2={env.bodyY + 1.5}
        stroke={HW_BEVEL}
        strokeWidth="1"
      />
      <line
        x1={env.bodyX + 3}
        y1={env.bodyY + env.bezelHeight - 1.5}
        x2={env.bodyX + env.bodyW - 3}
        y2={env.bodyY + env.bezelHeight - 1.5}
        stroke="#000000"
        strokeOpacity="0.22"
        strokeWidth="1.15"
      />

      {/* Modular-Slot Left & Right Hot-Swap Die-Cast Ejector Levers & Captive Thumbscrews */}
      {formFactor === 'modular-slot' && (
        <g>
          {[env.bodyX + 4, env.bodyX + env.bodyW - 14].map((lx, idx) => (
            <g key={idx}>
              <rect
                x={lx}
                y={env.bodyY + 8}
                width="10"
                height={env.bezelHeight - 16}
                rx="2"
                fill={`url(#${uid}-metal)`}
                stroke="#09090b"
                strokeWidth="0.95"
              />
              <rect
                x={lx + 1.5}
                y={env.bodyY + env.bezelHeight - 22}
                width="7"
                height="11"
                rx="1.4"
                fill="#19A9B8"
              />
              <circle
                cx={lx + 5}
                cy={env.bodyY + 15}
                r="2.8"
                fill="#1f1f25"
                stroke="#09090b"
                strokeWidth="0.7"
              />
            </g>
          ))}
        </g>
      )}

      {/* DIN-Rail Rear View: IEC/EN 60715 TS35 x 7.5mm Horizontal DIN Channel */}
      {formFactor === 'din-rail' && effFace === 'back' && (
        <g>
          <rect
            x="0"
            y={env.totalH / 2 - CAD.dinTs35ChannelHeight / 2}
            width={env.bodyW}
            height={CAD.dinTs35ChannelHeight}
            fill="#0b0b0e"
            stroke={HW_STROKE}
            strokeWidth="1.3"
          />
          <rect
            x={env.bodyW / 2 - 34}
            y={env.totalH / 2 - CAD.dinTs35ChannelHeight / 2 - 4}
            width="68"
            height="9"
            rx="1.5"
            fill={`url(#${uid}-metal)`}
            stroke="#09090b"
            strokeWidth="1"
          />
          <rect
            x={env.bodyW / 2 - 26}
            y={env.totalH / 2 + CAD.dinTs35ChannelHeight / 2 - 6}
            width="52"
            height="11"
            rx="1.5"
            fill="#c93b2b"
            stroke="#09090b"
            strokeWidth="1"
          />
          <text
            x={env.bodyW / 2}
            y={env.totalH / 2 + 4}
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '8.5px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              fill: '#a1a1aa',
            }}
          >
            IEC 60715 · TS35 × 7.5mm
          </text>
        </g>
      )}

      {/* DIN-Rail Portrait Header Stamp */}
      {formFactor === 'din-rail' && modelLabel && (
        <text
          x={env.bodyW / 2}
          y={env.bodyY + 20}
          textAnchor="middle"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '9.5px',
            fontWeight: 700,
            letterSpacing: '0.04em',
            fill: 'var(--foreground)',
          }}
        >
          {modelLabel}
        </text>
      )}

      {/* Rear Chassis Ground Lug Stamp */}
      {effFace === 'back' && formFactor !== 'din-rail' && (
        <g
          transform={`translate(${env.bodyX + env.bodyW - 22}, ${env.bodyY + env.bezelHeight - 16})`}
        >
          <circle
            cx="8"
            cy="6"
            r="4.6"
            fill={`url(#${uid}-gold)`}
            stroke="#09090b"
            strokeWidth="0.85"
          />
          <circle cx="8" cy="6" r="1.8" fill="#09090b" />
        </g>
      )}

      {assetTag && !isPortraitDin && (
        <text
          x={env.bodyX + env.bodyW - 10}
          y={env.bodyY + 12}
          textAnchor="end"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '7.5px',
            fontVariantNumeric: 'tabular-nums',
            fill: 'var(--muted-foreground)',
          }}
        >
          {assetTag}
        </text>
      )}

      {/* Auto-Flow Mounted Interior SVG <g> Bays */}
      {positionedChildren.map(({ child, key, x, y, bezelHeight }) => (
        <ChassisMountSlotContext.Provider
          key={key}
          value={{ uid, x, y, bezelHeight }}
        >
          {child}
        </ChassisMountSlotContext.Provider>
      ))}
    </>
  );

  // Mounted inside <RackElevation />: render directly as a pure SVG <g> at exact U-rail coordinates!
  if (rackSlot) {
    const isOppositeHalfDepth =
      rackSlot.mountFace !== 'both' &&
      rackSlot.mountFace !== rackSlot.activeFace;
    if (isOppositeHalfDepth) {
      return (
        <g
          transform={`translate(${rackSlot.x}, ${rackSlot.y})`}
          data-chassis-ghost=""
          style={{ opacity: 0.28 }}
        >
          <rect
            x={env.bodyX}
            y={env.bodyY}
            width={env.bodyW}
            height={env.bezelHeight}
            rx="2.5"
            fill="color-mix(in srgb, var(--foreground) 4%, var(--muted))"
            stroke={HW_STROKE}
            strokeDasharray="6 4"
            strokeWidth="1.2"
          />
          {modelLabel && (
            <text
              x={env.bodyX + env.bodyW / 2}
              y={env.bodyY + env.bezelHeight / 2 + 3}
              textAnchor="middle"
              style={{
                fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                fontSize: '9px',
                fill: 'var(--muted-foreground)',
              }}
            >
              {modelLabel} ({rackSlot.mountFace.toUpperCase()} RAIL)
            </text>
          )}
        </g>
      );
    }

    return (
      <g
        transform={`translate(${rackSlot.x}, ${rackSlot.y})`}
        data-chassis-frame=""
        data-form-factor={formFactor}
        data-face={effFace}
        data-u-height={u}
        style={getHardwareCssVars(surfaceColor)}
      >
        {surfaceColor && (
          <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        )}
        {interiorSvgNodes}
      </g>
    );
  }

  return (
    <div
      {...divProps}
      style={getHardwareCssVars(surfaceColor, style)}
      className={cn(
        'flex flex-col gap-2 font-sans select-none',
        isPortraitDin ? 'w-44 sm:w-52' : 'w-full',
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${env.totalW} ${env.totalH}`}
        data-chassis-frame=""
        data-form-factor={formFactor}
        data-span={formFactor === 'rack-19in' ? effSpan : undefined}
        data-face={effFace}
        data-u-height={
          formFactor === 'rack-19in' || formFactor === 'rack-10in' ? u : undefined
        }
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label={`${modelLabel ?? formFactor} (${effFace})`}
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        {interiorSvgNodes}
      </svg>

      {telemetryBar}
    </div>
  );
}

/**
 * Twin Half-Rack `19"` `1U` Shelf (`<TwinHalfRackShelf />`) — mounts two `504u`
 * half-rack appliances side-by-side with a `16u` center joiner bracket (`1024u` body + `2×48u` ears = `1120u`).
 */
export function TwinHalfRackShelf({
  left,
  right,
  u = 1,
  mounted = true,
  surfaceColor,
  idPrefix,
  className,
  style,
  ...divProps
}: React.ComponentProps<'div'> & {
  left: React.ReactNode;
  right: React.ReactNode;
  u?: RackUnitHeight;
  mounted?: boolean;
  surfaceColor?: string;
  idPrefix?: string;
}) {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId, idPrefix);
  const { slotHeight, bezelY, bezelHeight } = getRackVerticalMetrics(u);
  const halfW = CAD.bodyWidth['rack-19in-half']; // 504u
  const joinerW = CAD.halfRackJoinerWidth; // 16u
  const bodyW = CAD.bodyWidth['rack-19in']; // 1024u
  const totalW = CAD.earWidth * 2 + bodyW; // 1120u

  return (
    <div
      {...divProps}
      style={getHardwareCssVars(surfaceColor, style)}
      className={cn('flex w-full flex-col gap-2 select-none', className)}
    >
      <svg
        viewBox={`0 0 ${totalW} ${slotHeight}`}
        data-twin-half-shelf=""
        data-u-height={u}
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label="19-inch twin half-rack shelf"
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        <EiaRackEarSvg uid={uid} x={0} u={u} mounted={mounted} />
        <EiaRackEarSvg
          uid={uid}
          x={totalW - CAD.earWidth}
          u={u}
          mounted={mounted}
        />

        {/* Left Half-Rack Appliance Slot (504u) */}
        <rect
          x={CAD.earWidth}
          y={bezelY}
          width={halfW}
          height={bezelHeight}
          rx="2.5"
          fill={`url(#${uid}-chassis)`}
          stroke={HW_STROKE}
          strokeWidth="1.35"
        />

        {/* Center 16u Machined Joiner Coupling Bracket */}
        <rect
          x={CAD.earWidth + halfW}
          y={bezelY + 2}
          width={joinerW}
          height={bezelHeight - 4}
          rx="1.5"
          fill={`url(#${uid}-metal)`}
          stroke="#09090b"
          strokeWidth="1"
        />
        {[bezelY + 18, bezelY + bezelHeight - 18].map((sy, idx) => (
          <circle
            key={idx}
            cx={CAD.earWidth + halfW + joinerW / 2}
            cy={sy}
            r="2.6"
            fill="#1f1f25"
            stroke="#09090b"
            strokeWidth="0.7"
          />
        ))}

        {/* Right Half-Rack Appliance Slot (504u) */}
        <rect
          x={CAD.earWidth + halfW + joinerW}
          y={bezelY}
          width={halfW}
          height={bezelHeight}
          rx="2.5"
          fill={`url(#${uid}-chassis)`}
          stroke={HW_STROKE}
          strokeWidth="1.35"
        />

        <ChassisMountSlotContext.Provider
          value={{
            uid,
            x: CAD.earWidth + 12,
            y: bezelY,
            bezelHeight,
          }}
        >
          {left}
        </ChassisMountSlotContext.Provider>
        <ChassisMountSlotContext.Provider
          value={{
            uid,
            x: CAD.earWidth + halfW + joinerW + 12,
            y: bezelY,
            bezelHeight,
          }}
        >
          {right}
        </ChassisMountSlotContext.Provider>
      </svg>
    </div>
  );
}
