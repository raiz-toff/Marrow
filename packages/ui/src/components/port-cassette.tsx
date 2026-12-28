'use client';

import React, { createContext, useContext, useId, useRef, useState } from 'react';
import { cn, type DeviceStatus, type LinkMode } from '../lib/utils.js';
import {
  CAD,
  EiaRackEarSvg,
  HW_BEVEL,
  HW_STROKE,
  HW_STROKE_SUBTLE,
  HardwareCadDefs,
  SIGNAL_HEX,
  flattenElementChildren,
  getHardwareCssVars,
  getRackVerticalMetrics,
  sanitizeSvgId,
  type PortAnchorMap,
  type PortNumberingOrder,
} from './hardware-defs.js';

export { EiaRackEarSvg, getRackVerticalMetrics };
export const PortCadDefs = HardwareCadDefs;

export interface PortVlanPip {
  vlan?: number | string;
  name?: string;
  color: string;
}

export interface PortSvgRenderContext {
  uid: string;
  connected: boolean;
  flipped: boolean;
  leftLed?: string;
  rightLed?: string;
  signalColor?: string;
}

export interface PortSpecConfig {
  readonly mediaKey: string;
  readonly mediaLabel: string;
  readonly viewWidth: number;
  readonly viewHeight: number;
  readonly cassetteWidth: string;
  readonly cassetteWidthLg: string;
  readonly rightLedKind?: 'poe' | 'optical' | 'power' | 'rf';
  readonly defaultSignal?: string;
  readonly dashedBorder?: boolean;
  readonly flippable?: boolean;
  readonly integratedLeds?: boolean;
  readonly renderSvg: (ctx: PortSvgRenderContext) => React.ReactNode;
}

export interface BasePortProps
  extends Omit<React.ComponentProps<'button'>, 'color'> {
  /** Silkscreen port designation (`"01"`, `"24"`, `"S1"`, `"WG0"`). */
  label?: number | string;
  /**
   * Silkscreen & latch orientation:
   * - `"top"` (default): Silkscreen window above port, circuit bar below.
   * - `"bottom"`: Circuit bar above, latch flipped downward, silkscreen below (row-2 ganged MagJack).
   * - `"none"`: Connector insert only.
   */
  labelPosition?: 'top' | 'bottom' | 'none';
  /** Operational link state (`"up"`, `"degraded"`, `"down"`, `"planned"`, `"unknown"`). @default "up" */
  status?: DeviceStatus;
  /** Logical link mode (`"access"`, `"trunk"`, `"routed"`, `"tunnel"`, etc.). */
  mode?: LinkMode;
  /** Keystone circuit / VLAN colour insert hex. */
  color?: string;
  /** Tagged VLANs on an 802.1Q trunk (renders segmented circuit strip). */
  vlans?: readonly (PortVlanPip | string)[];
  /** Power over Ethernet delivery state (lights right-hand Saffron SMD LED). */
  poe?: boolean | 'af' | 'at' | 'bt';
  /** Connected neighbor hostname (used for hover telemetry in `<PatchPanel />` / `<SwitchUnit />`). */
  peer?: string;
  /** Connected neighbor interface (e.g. `"eth0"`, `"ix0"`). */
  peerPort?: string;
  /** Line rate label (e.g. `"2.5G"`, `"10G"`, `"100G"`). */
  speed?: string;
  /** Whether a patch cord or logical session is active on this port. @default true */
  connected?: boolean;
  /** Reserved management-only port state. */
  reserved?: boolean;
  /** Highlighted hover/focus state. */
  selected?: boolean;
  /** Locked selection state. */
  pinned?: boolean;
  /** Display scale (`"default"` 1× panel density or `"lg"` 1.65× macro inspection scale). @default "default" */
  size?: 'default' | 'lg';
  /** Optional custom anodized cassette finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Optional deterministic SVG `<defs>` ID prefix for headless SSR / `:5200` static builds. */
  idPrefix?: string;
}

export interface PortGroupProps extends React.ComponentProps<'div'> {
  /**
   * Physical gang matrix arrangement:
   * - `1`: Horizontal machined keystone / SFP bank (`[01][02][03]...`).
   * - `2`: Dual-row back-to-back stamped metal Switch MagJack (`[01][03]...` over flipped `[02][04]...`).
   * @default 1
   */
  rows?: 1 | 2;
  /**
   * Port numbering cadence across multi-row switch/panel banks:
   * - `"odd-even-vertical"`: Top odd (`1, 3, 5...`), bottom even (`2, 4, 6...`) — Cisco/Arista/Ubiquiti standard.
   * - `"row-major"`: Top `1..N/2`, bottom `N/2+1..N`.
   * - `"bottom-up"`: Bottom odd (`1, 3, 5...`), top even (`2, 4, 6...`).
   * @default "odd-even-vertical"
   */
  numbering?: PortNumberingOrder;
  /**
   * Pitch density:
   * - `"standard"`: Full `1:1` macro keystone pitch (`~70u` per column).
   * - `"1u-compact"`: High-density `1U` switch pitch (`34u` RJ45, `36u` SFP+, `52u` QSFP28; fits 48p + 4×SFP28 in `1024u × 92u`).
   * @default "standard"
   */
  density?: 'standard' | '1u-compact';
  /** Optional laser-etched bank header on the metal bezel (`"PATCH · 01-06"`, `"10G UPLINK"`). */
  label?: string;
  /** Scale (`"default"` 1× or `"lg"` 1.45× inspection scale). @default "default" */
  size?: 'default' | 'lg';
  /** Optional explicit X offset when mounted inside `<ChassisFrame />`. */
  x?: number;
  /** Alignment inside `<ChassisFrame />` auto-flow bay cursor. @default "left" */
  align?: 'left' | 'right';
  /** Optional custom anodized frame finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Optional deterministic SVG `<defs>` ID prefix. */
  idPrefix?: string;
}

export type PortComponentWithSpec<P = BasePortProps> = React.FC<P> & {
  Group: typeof PortGroup;
  portSpec: PortSpecConfig;
};

export const PORT_STATUS_HEX: Record<DeviceStatus, string> = SIGNAL_HEX;

/** Context provided by `<ChassisFrame />` so `<PortBank />` / `<DriveBay />` mount as pure SVG `<g>` bays without inner `<svg>` or `<div>` wrappers. */
export interface ChassisMountSlotContextValue {
  uid: string;
  x: number;
  y: number;
  bezelHeight: number;
}

export const ChassisMountSlotContext =
  createContext<ChassisMountSlotContextValue | null>(null);

/** Crisp hardware SMD LED micro-prism rendered inside a metal connector shield. */
export function SmdLedSvg({
  x,
  y,
  w = 8.5,
  h = 4.2,
  color,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  color?: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="1"
        fill={color ?? '#1c1c22'}
        stroke="#09090b"
        strokeOpacity="0.7"
        strokeWidth="0.75"
      />
      <rect
        x={x + 1}
        y={y + 0.8}
        width={w - 2}
        height={1.1}
        rx="0.5"
        fill="#ffffff"
        fillOpacity={color ? 0.45 : 0.08}
      />
    </g>
  );
}

export function resolvePortSignals(
  spec: PortSpecConfig,
  props: Pick<
    BasePortProps,
    'connected' | 'reserved' | 'status' | 'poe' | 'color' | 'vlans' | 'mode'
  >,
) {
  const connected = props.connected ?? true;
  const reserved = props.reserved ?? false;
  const status = props.status ?? 'up';
  const pips: PortVlanPip[] = (props.vlans ?? []).map((v) =>
    typeof v === 'string' ? { color: v } : v,
  );
  const isTrunk = props.mode === 'trunk' || pips.length > 1;

  const leftLed = !connected
    ? undefined
    : reserved
      ? '#f2af54'
      : PORT_STATUS_HEX[status];

  const rightLed = !connected
    ? undefined
    : props.poe || spec.rightLedKind === 'power'
      ? '#f2af54'
      : spec.rightLedKind === 'optical' || spec.rightLedKind === 'rf'
        ? '#19A9B8'
        : undefined;

  const primarySignal =
    props.color ??
    pips[0]?.color ??
    (connected
      ? spec.defaultSignal ??
        (props.mode === 'routed' || props.mode === 'tunnel'
          ? '#19A9B8'
          : isTrunk
            ? '#58a9e9'
            : '#58a9e9')
      : undefined);

  return { connected, reserved, pips, leftLed, rightLed, primarySignal };
}

/**
 * Pure SVG `<g>` keystone / switch port unit mountable inside any unified `<svg>` chassis
 * (`<PortGroup />`, `<PatchPanel />`, `<ChassisFrame />`, `<SwitchUnit />`).
 * Supports standard macro scale (`68u` row) and `1U` high-density compact scale (`36u` row)
 * with roving `tabIndex` and 2D arrow-key keyboard matrix navigation.
 */
export function MountedPortSlotSvg({
  uid,
  spec,
  x,
  y,
  slotWidth,
  slotHeight,
  compact = false,
  props,
  flipped = false,
  selected = false,
  pinned = false,
  tabIndex = 0,
  nodeRef,
  onHover,
  onSelect,
  onNavigate,
}: {
  uid: string;
  spec: PortSpecConfig;
  x: number;
  y: number;
  slotWidth: number;
  slotHeight?: number;
  compact?: boolean;
  props: BasePortProps;
  flipped?: boolean;
  selected?: boolean;
  pinned?: boolean;
  tabIndex?: number;
  nodeRef?: (el: SVGGElement | null) => void;
  onHover?: () => void;
  onSelect?: () => void;
  onNavigate?: (dir: 'left' | 'right' | 'up' | 'down') => void;
}) {
  const { connected, reserved, pips, leftLed, rightLed, primarySignal } =
    resolvePortSignals(spec, props);
  const showLabelBand = (props.labelPosition ?? 'top') !== 'none';

  // Geometry metrics for Standard (`68u`) vs Compact `1U` (`36u`) slots
  const labelBandH = showLabelBand ? (compact ? 10 : 20) : 0;
  const barH = compact ? 2.6 : 4;
  const targetH =
    slotHeight ??
    (compact
      ? showLabelBand
        ? CAD.compactRowHeight
        : 26
      : labelBandH + spec.viewHeight + barH);

  const availPortH = Math.max(14, targetH - labelBandH - barH);
  const availPortW = Math.max(16, slotWidth - (compact ? 2.4 : 4));
  const portScale = compact
    ? Math.min(availPortW / spec.viewWidth, availPortH / spec.viewHeight)
    : Math.min(1, availPortW / spec.viewWidth);

  const scaledPortW = spec.viewWidth * portScale;
  const scaledPortH = spec.viewHeight * portScale;
  const portOffsetX = (slotWidth - scaledPortW) / 2;
  const portExtraY = (availPortH - scaledPortH) / 2;

  const portY = (flipped ? barH : labelBandH) + portExtraY;
  const labelY = flipped ? barH + availPortH : 0;
  const barY = flipped ? 0 : labelBandH + availPortH;
  const totalH = targetH;

  const segColors =
    connected && pips.length > 1
      ? pips.slice(0, 6).map((p) => p.color)
      : connected && primarySignal
        ? [primarySignal]
        : [];

  const isHighlighted = Boolean(
    selected || pinned || props.selected || props.pinned,
  );

  return (
    <g
      ref={nodeRef}
      transform={`translate(${x}, ${y})`}
      role="button"
      tabIndex={tabIndex}
      data-port-cassette=""
      data-port-media={spec.mediaKey}
      aria-pressed={isHighlighted}
      aria-label={
        props['aria-label'] ??
        `Port ${props.label ?? spec.mediaKey} (${spec.mediaLabel})${
          props.peer ? ` connected to ${props.peer}` : connected ? '' : ' unpatched'
        }`
      }
      onMouseEnter={(e) => {
        onHover?.();
        props.onMouseEnter?.(e as unknown as React.MouseEvent<HTMLButtonElement>);
      }}
      onFocus={(e) => {
        onHover?.();
        props.onFocus?.(e as unknown as React.FocusEvent<HTMLButtonElement>);
      }}
      onClick={(e) => {
        onSelect?.();
        props.onClick?.(e as unknown as React.MouseEvent<HTMLButtonElement>);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.();
          props.onClick?.(e as unknown as React.MouseEvent<HTMLButtonElement>);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          onNavigate?.('left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          onNavigate?.('right');
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          onNavigate?.('up');
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          onNavigate?.('down');
        }
      }}
      className="group cursor-pointer outline-none focus-visible:outline-none"
    >
      {/* Silkscreen designation window + SMD LEDs */}
      {showLabelBand &&
        (compact ? (
          <g transform={`translate(0, ${labelY})`}>
            {!spec.integratedLeds && (
              <>
                <SmdLedSvg x={2} y={2.6} w={4.4} h={2.6} color={leftLed} />
                <SmdLedSvg
                  x={slotWidth - 6.4}
                  y={2.6}
                  w={4.4}
                  h={2.6}
                  color={rightLed}
                />
              </>
            )}
            {props.label !== undefined && (
              <text
                x={slotWidth / 2}
                y="7.6"
                textAnchor="middle"
                style={{
                  fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                  fontSize: '7.4px',
                  fontWeight: isHighlighted ? 700 : 600,
                  fontVariantNumeric: 'tabular-nums',
                  fill: connected
                    ? 'var(--foreground)'
                    : 'color-mix(in srgb, var(--muted-foreground) 68%, transparent)',
                }}
              >
                {props.label}
              </text>
            )}
          </g>
        ) : (
          <g transform={`translate(0, ${labelY})`}>
            <rect
              x="2.5"
              y="2.5"
              width={slotWidth - 5}
              height="15"
              rx="2"
              fill="color-mix(in srgb, var(--background) 78%, var(--muted))"
              stroke={HW_STROKE_SUBTLE}
              strokeWidth="0.85"
            />
            {!spec.integratedLeds && (
              <>
                <SmdLedSvg x={5.5} y={7.8} w={7} h={4.2} color={leftLed} />
                <SmdLedSvg
                  x={slotWidth - 12.5}
                  y={7.8}
                  w={7}
                  h={4.2}
                  color={rightLed}
                />
              </>
            )}
            {props.label !== undefined && (
              <text
                x={slotWidth / 2}
                y="13.4"
                textAnchor="middle"
                style={{
                  fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                  fontSize: '10.5px',
                  fontWeight: isHighlighted ? 700 : 600,
                  fontVariantNumeric: 'tabular-nums',
                  fill: connected
                    ? 'var(--foreground)'
                    : 'color-mix(in srgb, var(--muted-foreground) 65%, transparent)',
                }}
              >
                {props.label}
              </text>
            )}
          </g>
        ))}

      {/* Die-cut recessed dark keystone aperture + uniform-scaled connector SVG */}
      <g
        transform={`translate(${portOffsetX}, ${portY}) scale(${portScale})`}
        style={{ opacity: connected ? 1 : 0.66 }}
      >
        <g
          transform={
            flipped && spec.flippable
              ? `translate(${spec.viewWidth}, ${spec.viewHeight}) rotate(180)`
              : undefined
          }
        >
          {spec.renderSvg({
            uid,
            connected,
            flipped,
            leftLed,
            rightLed,
            signalColor: primarySignal,
          })}
        </g>
      </g>

      {/* Flush Keystone Circuit / VLAN Color Designation Insert Bar */}
      <g transform={`translate(${compact ? 2 : 3}, ${barY + 0.3})`}>
        <rect
          x="0"
          y="0"
          width={Math.max(4, slotWidth - (compact ? 4 : 6))}
          height={compact ? 2.1 : 3}
          rx="0.9"
          fill="#121216"
        />
        {segColors.map((c, idx) => {
          const totalW = Math.max(4, slotWidth - (compact ? 4 : 6));
          const gap = segColors.length > 1 ? 1 : 0;
          const segW =
            (totalW - gap * (segColors.length - 1)) / segColors.length;
          return (
            <rect
              key={idx}
              x={idx * (segW + gap)}
              y="0"
              width={Math.max(1, segW)}
              height={compact ? 2.1 : 3}
              rx="0.7"
              fill={c}
              fillOpacity={reserved ? 0.55 : 1}
            />
          );
        })}
      </g>

      {/* Precision CAD selection / pin / keyboard focus-visible bezel highlight */}
      <rect
        x="0.8"
        y="0.8"
        width={slotWidth - 1.6}
        height={totalH - 1.6}
        rx={compact ? 2 : 3}
        fill="none"
        stroke="#19A9B8"
        strokeWidth={pinned || props.pinned ? 1.7 : 1.3}
        className={cn(
          isHighlighted
            ? 'opacity-100'
            : 'opacity-0 group-focus-visible:opacity-100',
        )}
      />
    </g>
  );
}

/** Snap-in Blank Keystone Dust Cover Insert (adapts cleanly to both compact `36u` and macro `70u` slots). */
export function BlankKeystoneSvg({
  uid,
  x,
  y,
  slotWidth = 64,
  slotHeight,
  compact = false,
  slotNumber,
}: {
  uid: string;
  x: number;
  y: number;
  slotWidth?: number;
  slotHeight?: number;
  compact?: boolean;
  slotNumber?: number | string;
}) {
  const labelH = slotNumber !== undefined ? (compact ? 10 : 20) : 0;
  const totalH = slotHeight ?? (compact ? CAD.compactRowHeight : labelH + 44 + 4);
  const coverH = Math.max(14, totalH - labelH - (compact ? 3 : 4));

  return (
    <g transform={`translate(${x}, ${y})`} data-blank-keystone="">
      {slotNumber !== undefined &&
        (compact ? (
          <text
            x={slotWidth / 2}
            y="7.6"
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '7.2px',
              fontVariantNumeric: 'tabular-nums',
              fill: 'color-mix(in srgb, var(--muted-foreground) 50%, transparent)',
            }}
          >
            {slotNumber}
          </text>
        ) : (
          <g>
            <rect
              x="2.5"
              y="2.5"
              width={slotWidth - 5}
              height="15"
              rx="2"
              fill="color-mix(in srgb, var(--background) 65%, var(--muted))"
              stroke="color-mix(in srgb, var(--border) 80%, transparent)"
              strokeWidth="0.75"
            />
            <text
              x={slotWidth / 2}
              y="13.4"
              textAnchor="middle"
              style={{
                fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                fontSize: '10px',
                fontVariantNumeric: 'tabular-nums',
                fill: 'color-mix(in srgb, var(--muted-foreground) 55%, transparent)',
              }}
            >
              {slotNumber}
            </text>
          </g>
        ))}

      <g transform={`translate(2, ${labelH + 1})`}>
        <rect
          x="0"
          y="0"
          width={Math.max(8, slotWidth - 4)}
          height={Math.max(10, coverH - 2)}
          rx="2"
          fill={`url(#${uid}-chassis)`}
          stroke="#09090b"
          strokeOpacity="0.65"
          strokeWidth="1"
        />
        <rect
          x="3"
          y="2.5"
          width={Math.max(4, slotWidth - 10)}
          height={Math.max(5, coverH - 7)}
          rx="1.2"
          fill="color-mix(in srgb, var(--foreground) 4%, var(--muted))"
          stroke="color-mix(in srgb, var(--foreground) 12%, var(--border))"
          strokeWidth="0.7"
        />
      </g>
    </g>
  );
}

/**
 * Standalone Single-Port Cassette — renders 100% inside a single unified `<svg>`
 * (brushed metal housing, recessed designation window, connector bore, and circuit insert).
 */
export function PortCassette({
  spec,
  size = 'default',
  surfaceColor,
  idPrefix,
  className,
  style,
  ...props
}: BasePortProps & { spec: PortSpecConfig }) {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId, idPrefix);
  const flipped = props.labelPosition === 'bottom';
  const showLabelBand = (props.labelPosition ?? 'top') !== 'none';
  const slotW = spec.viewWidth + 8;
  const totalH = (showLabelBand ? 20 : 0) + spec.viewHeight + 6;
  const scale = size === 'lg' ? 0.84 : 0.52;

  return (
    <span
      style={getHardwareCssVars(surfaceColor, style)}
      className={cn(
        'inline-flex shrink-0 select-none align-middle',
        className,
      )}
    >
      <svg
        width={Math.round(slotW * scale)}
        height={Math.round(totalH * scale)}
        viewBox={`0 0 ${slotW} ${totalH}`}
        className="block overflow-visible"
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        <rect
          x="0.75"
          y="0.75"
          width={slotW - 1.5}
          height={totalH - 1.5}
          rx="4.5"
          fill={`url(#${uid}-chassis)`}
          stroke={spec.dashedBorder ? '#19A9B8' : HW_STROKE}
          strokeDasharray={spec.dashedBorder ? '4 2.5' : undefined}
          strokeWidth="1.2"
        />
        <MountedPortSlotSvg
          uid={uid}
          spec={spec}
          x={0}
          y={1}
          slotWidth={slotW}
          props={props}
          flipped={flipped}
          selected={props.selected}
          pinned={props.pinned}
        />
      </svg>
    </span>
  );
}

/** Extract `PortSpecConfig` from any `<*Port />` React element. */
export function extractElementPortSpec(
  el: React.ReactElement,
): PortSpecConfig | undefined {
  const t = el.type as unknown as { portSpec?: PortSpecConfig };
  return t?.portSpec;
}

export interface PortMatrixCell {
  itemIndex: number;
  colIdx: number;
  rowIdx: number;
  element: React.ReactElement<BasePortProps>;
  spec: PortSpecConfig;
  x: number;
  y: number;
  width: number;
  height: number;
  flipped: boolean;
}

/** Pure layout planner for `<PortGroup />` / `<PortBank />` (shared by standalone SVG, `<ChassisFrame />`, and `:5200` static planner). */
export function computePortBankLayout({
  items,
  rows = 1,
  numbering = 'odd-even-vertical',
  density = 'standard',
  framed = true,
  hasLabel = false,
}: {
  items: ReadonlyArray<React.ReactElement<BasePortProps>>;
  rows?: 1 | 2;
  numbering?: PortNumberingOrder;
  density?: 'standard' | '1u-compact';
  framed?: boolean;
  hasLabel?: boolean;
}) {
  const compact = density === '1u-compact';
  const numCols = rows === 2 ? Math.ceil(items.length / 2) : items.length;
  const grid: Array<Array<{ itemIndex: number; el: React.ReactElement<BasePortProps>; spec: PortSpecConfig } | undefined>> =
    Array.from({ length: numCols }, () => []);

  items.forEach((el, idx) => {
    const spec = extractElementPortSpec(el);
    if (!spec) return;
    if (rows === 1) {
      grid[idx]![0] = { itemIndex: idx, el, spec };
    } else if (numbering === 'row-major') {
      const r = idx < numCols ? 0 : 1;
      const c = idx < numCols ? idx : idx - numCols;
      if (grid[c]) grid[c]![r] = { itemIndex: idx, el, spec };
    } else if (numbering === 'bottom-up') {
      const c = Math.floor(idx / 2);
      const r = idx % 2 === 0 ? 1 : 0;
      if (grid[c]) grid[c]![r] = { itemIndex: idx, el, spec };
    } else {
      // 'odd-even-vertical' (default): 0->(0,0), 1->(0,1), 2->(1,0), 3->(1,1)
      const c = Math.floor(idx / 2);
      const r = idx % 2;
      if (grid[c]) grid[c]![r] = { itemIndex: idx, el, spec };
    }
  });

  const colWidths = grid.map((col) => {
    const widths = col
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) =>
        compact
          ? (CAD.compactPitchX[c.spec.mediaKey] ?? 34)
          : c.spec.viewWidth + 6,
      );
    return widths.length > 0 ? Math.max(...widths) : compact ? 34 : 70;
  });

  const outerPadX = framed ? (compact ? 8 : 12) : 3;
  const headerH = framed ? (hasLabel ? (compact ? 15 : 20) : compact ? 5 : 8) : 3;
  const footerPad = framed ? (compact ? 5 : 8) : 3;
  const singleRowH = compact ? CAD.compactRowHeight : 68;
  const ribW = compact ? 1.2 : 2;
  const midSeamH = rows === 2 ? (compact ? CAD.compactMidRib : 3) : 0;

  const innerW =
    colWidths.reduce((acc, w) => acc + w, 0) +
    Math.max(0, numCols - 1) * ribW;
  const innerH = rows === 2 ? singleRowH * 2 + midSeamH : singleRowH;
  const viewW = innerW + outerPadX * 2;
  const viewH = headerH + innerH + footerPad;

  let runningX = outerPadX;
  const colPositions = colWidths.map((w) => {
    const cx = runningX;
    runningX += w + ribW;
    return cx;
  });

  const cells: PortMatrixCell[] = [];
  const anchors: PortAnchorMap = {};

  grid.forEach((col, colIdx) => {
    const colX = colPositions[colIdx]!;
    const colW = colWidths[colIdx]!;
    col.forEach((entry, rowIdx) => {
      if (!entry) return;
      const isRow2 = rows === 2 && rowIdx === 1;
      const slotY = isRow2 ? headerH + singleRowH + midSeamH : headerH;
      const portId = String(entry.el.props.label ?? entry.itemIndex + 1);
      cells.push({
        itemIndex: entry.itemIndex,
        colIdx,
        rowIdx,
        element: entry.el,
        spec: entry.spec,
        x: colX,
        y: slotY,
        width: colW,
        height: singleRowH,
        flipped: isRow2 || entry.el.props.labelPosition === 'bottom',
      });
      anchors[portId] = {
        id: portId,
        index: entry.itemIndex + 1,
        x: colX + colW / 2,
        y: slotY + singleRowH / 2,
        media: entry.spec.mediaKey,
        face: 'front',
      };
    });
  });

  return {
    compact,
    numCols,
    colWidths,
    colPositions,
    outerPadX,
    headerH,
    singleRowH,
    ribW,
    midSeamH,
    innerW,
    innerH,
    viewW,
    viewH,
    cells,
    anchors,
  };
}

/** Pure SVG `<g>` interior renderer for `<PortGroup />` / `<PortBank />` (supports roving `tabIndex` & 2D arrow-key navigation). */
export function PortBankSvgGroup({
  uid,
  x = 0,
  y = 0,
  rows = 1,
  numbering = 'odd-even-vertical',
  density = 'standard',
  framed = true,
  label,
  items,
}: {
  uid: string;
  x?: number;
  y?: number;
  rows?: 1 | 2;
  numbering?: PortNumberingOrder;
  density?: 'standard' | '1u-compact';
  framed?: boolean;
  label?: string;
  items: ReadonlyArray<React.ReactElement<BasePortProps>>;
}) {
  const layout = computePortBankLayout({
    items,
    rows,
    numbering,
    density,
    framed,
    hasLabel: Boolean(label),
  });

  const [activeItemIdx, setActiveItemIdx] = useState(0);
  const [pinnedItemIdx, setPinnedItemIdx] = useState<number | null>(null);
  const nodeRefs = useRef<Map<string, SVGGElement>>(new Map());

  const moveFocus = (colIdx: number, rowIdx: number, dir: 'left' | 'right' | 'up' | 'down') => {
    const nextCol =
      dir === 'left'
        ? Math.max(0, colIdx - 1)
        : dir === 'right'
          ? Math.min(layout.numCols - 1, colIdx + 1)
          : colIdx;
    const nextRow =
      dir === 'up' ? 0 : dir === 'down' ? Math.min(rows - 1, rowIdx + 1) : rowIdx;
    const target = layout.cells.find(
      (c) => c.colIdx === nextCol && c.rowIdx === nextRow,
    );
    if (target) {
      setActiveItemIdx(target.itemIndex);
      nodeRefs.current.get(`${target.colIdx}-${target.rowIdx}`)?.focus();
    }
  };

  return (
    <g transform={`translate(${x}, ${y})`} data-port-bank="">
      {framed && (
        <>
          <rect
            x="1"
            y="1"
            width={layout.viewW - 2}
            height={layout.viewH - 2}
            rx="5"
            fill={`url(#${uid}-chassis)`}
            stroke={HW_STROKE}
            strokeWidth="1.3"
          />
          <line
            x1="7"
            y1="2.4"
            x2={layout.viewW - 7}
            y2="2.4"
            stroke={HW_BEVEL}
            strokeWidth="1"
          />
          {[
            [5.5, 5.5],
            [layout.viewW - 5.5, 5.5],
            [5.5, layout.viewH - 5.5],
            [layout.viewW - 5.5, layout.viewH - 5.5],
          ].map(([rx, ry], idx) => (
            <circle
              key={idx}
              cx={rx}
              cy={ry}
              r="1.7"
              fill="#141418"
              stroke={HW_STROKE}
              strokeWidth="0.75"
            />
          ))}
        </>
      )}

      {framed && label && (
        <g>
          <text
            x={layout.outerPadX + 2}
            y={layout.compact ? 11.5 : 14.5}
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: layout.compact ? '8px' : '10px',
              fontWeight: 600,
              letterSpacing: '0.04em',
              fill: 'var(--muted-foreground)',
            }}
          >
            {label}
          </text>
          <text
            x={layout.viewW - layout.outerPadX - 2}
            y={layout.compact ? 11.5 : 14.5}
            textAnchor="end"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: layout.compact ? '8px' : '10px',
              fontVariantNumeric: 'tabular-nums',
              fill: 'var(--muted-foreground)',
            }}
          >
            {items.length}P
          </text>
        </g>
      )}

      {/* Die-cut recessed metal aperture bezel */}
      <rect
        x={layout.outerPadX - 1.5}
        y={layout.headerH - 1.5}
        width={layout.innerW + 3}
        height={layout.innerH + 3}
        rx="3"
        fill="#09090b"
        stroke={HW_STROKE}
        strokeWidth="1.1"
      />

      {/* Vertical column partition ribs */}
      {layout.colPositions.map((colX, colIdx) =>
        colIdx > 0 ? (
          <rect
            key={`rib-${colIdx}`}
            x={colX - layout.ribW}
            y={layout.headerH}
            width={layout.ribW}
            height={layout.innerH}
            fill={`url(#${uid}-metal)`}
          />
        ) : null,
      )}

      {/* Horizontal mid-rib for dual-row banks */}
      {rows === 2 && (
        <rect
          x={layout.outerPadX}
          y={layout.headerH + layout.singleRowH}
          width={layout.innerW}
          height={layout.midSeamH}
          fill={`url(#${uid}-metal)`}
        />
      )}

      {/* Mounted Port Inserts */}
      {layout.cells.map((cell) => {
        const key = `${cell.colIdx}-${cell.rowIdx}`;
        const isPinned = pinnedItemIdx === cell.itemIndex;
        return (
          <MountedPortSlotSvg
            key={cell.element.key ?? key}
            uid={uid}
            spec={cell.spec}
            x={cell.x}
            y={cell.y}
            slotWidth={cell.width}
            slotHeight={cell.height}
            compact={layout.compact}
            props={cell.element.props}
            flipped={cell.flipped}
            pinned={isPinned}
            tabIndex={activeItemIdx === cell.itemIndex ? 0 : -1}
            nodeRef={(node) => {
              if (node) nodeRefs.current.set(key, node);
              else nodeRefs.current.delete(key);
            }}
            onHover={() => setActiveItemIdx(cell.itemIndex)}
            onSelect={() =>
              setPinnedItemIdx((prev) =>
                prev === cell.itemIndex ? null : cell.itemIndex,
              )
            }
            onNavigate={(dir) => moveFocus(cell.colIdx, cell.rowIdx, dir)}
          />
        );
      })}
    </g>
  );
}

/** Compute intrinsic width & height of a `<PortGroup />` / `<PortBank />` when auto-flow packed inside `<ChassisFrame />`. */
export function measurePortGroupBay(props: PortGroupProps): {
  width: number;
  height: number;
} {
  const items = flattenElementChildren<BasePortProps>(props.children);
  const layout = computePortBankLayout({
    items,
    rows: props.rows ?? 1,
    numbering: props.numbering ?? 'odd-even-vertical',
    density: props.density ?? '1u-compact',
    framed: false,
    hasLabel: false,
  });
  return { width: layout.viewW, height: layout.viewH };
}

/**
 * Machined Sheet-Metal SVG `<PortGroup />` (`PortBank`) — renders standalone as a unified `<svg>`
 * sub-module OR auto-mounts as a frameless `<g>` aperture inside `<ChassisFrame />`.
 */
function PortGroupBase({
  rows = 1,
  numbering = 'odd-even-vertical',
  density,
  label,
  size = 'default',
  x: _x,
  align: _align,
  surfaceColor,
  idPrefix,
  children,
  className,
  style,
  ...divProps
}: PortGroupProps) {
  const chassisSlot = useContext(ChassisMountSlotContext);
  const rawId = useId();
  const uid = chassisSlot?.uid ?? sanitizeSvgId(rawId, idPrefix);

  const items = flattenElementChildren<BasePortProps>(children);

  const allHaveSpecs =
    items.length > 0 && items.every((el) => Boolean(extractElementPortSpec(el)));

  // Dual-mode 1: Inside <ChassisFrame />, mount directly as a pure SVG <g> bay (zero HTML wrapper!)
  if (chassisSlot && allHaveSpecs) {
    const effDensity = density ?? '1u-compact';
    const layout = computePortBankLayout({
      items,
      rows,
      numbering,
      density: effDensity,
      framed: false,
      hasLabel: false,
    });
    const centeredY =
      chassisSlot.y + Math.max(0, (chassisSlot.bezelHeight - layout.viewH) / 2);
    return (
      <PortBankSvgGroup
        uid={uid}
        x={chassisSlot.x}
        y={centeredY}
        rows={rows}
        numbering={numbering}
        density={effDensity}
        framed={false}
        items={items}
      />
    );
  }

  if (!allHaveSpecs) {
    return (
      <div
        role="group"
        aria-label={label ?? 'Bundled port group'}
        {...divProps}
        className={cn('inline-flex items-center gap-1', className)}
      >
        {children}
      </div>
    );
  }

  const effDensity = density ?? 'standard';
  const layout = computePortBankLayout({
    items,
    rows,
    numbering,
    density: effDensity,
    framed: true,
    hasLabel: Boolean(label),
  });
  const scale =
    effDensity === '1u-compact'
      ? size === 'lg'
        ? 1.15
        : 0.9
      : size === 'lg'
        ? 0.78
        : 0.52;

  return (
    <div
      role="group"
      aria-label={label ?? 'Bundled port group'}
      {...divProps}
      style={getHardwareCssVars(surfaceColor, style)}
      className={cn('inline-flex shrink-0 select-none', className)}
    >
      <svg
        width={Math.round(layout.viewW * scale)}
        height={Math.round(layout.viewH * scale)}
        viewBox={`0 0 ${layout.viewW} ${layout.viewH}`}
        className="block max-w-full h-auto"
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        <PortBankSvgGroup
          uid={uid}
          rows={rows}
          numbering={numbering}
          density={effDensity}
          framed
          label={label}
          items={items}
        />
      </svg>
    </div>
  );
}

export const PortGroup = Object.assign(PortGroupBase, {
  baySpec: {
    kind: 'port-bank',
    measure: measurePortGroupBay,
  },
});

export const PortBank = PortGroup;
