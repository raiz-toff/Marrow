'use client';

import React, { useContext, useId, useMemo, useState } from 'react';
import {
  ArrowsClockwiseIcon,
  ArrowRightIcon,
  PushPinSimpleIcon,
} from '@phosphor-icons/react';
import { cn } from '../lib/utils.js';
import {
  CAD,
  EiaRackEarSvg,
  HW_BEVEL,
  HW_STROKE,
  HW_STROKE_SUBTLE,
  HardwareCadDefs,
  RackCabinetSlotContext,
  flattenElementChildren,
  getEia310EarHoles,
  getHardwareCssVars,
  getRackVerticalMetrics,
  sanitizeSvgId,
  type HardwareFace,
  type PortAnchorMap,
  type RackUnitHeight,
} from './hardware-defs.js';
import { PatchPanel, resolvePatchPanelGeometry } from './patch-panel.js';
import { SwitchUnit, resolveSwitchPortAnchors } from './switch-unit.js';
import { FirewallUnit, resolveFirewallPortAnchors } from './firewall-unit.js';

/* -------------------------------------------------------------------------- */
/* <BlankPanel /> (1U / 2U Blanking, Perforated Vent, & Brush Cable Strip)    */
/* -------------------------------------------------------------------------- */

export interface BlankPanelProps extends React.ComponentProps<'div'> {
  /** Filler plate variant (`"solid"` anodized plate, `"vented"` perforated airflow mesh, or `"brush"` nylon cable pass-through). @default "solid" */
  variant?: 'solid' | 'vented' | 'brush';
  /** Rack standard (`"rack-19in"` `1120u` or `"rack-10in"` `608u`). @default "rack-19in" */
  formFactor?: 'rack-19in' | 'rack-10in';
  /** Linear U height (`1` or `2`). @default 1 */
  u?: 1 | 2;
  /** Optional silkscreen stamp (`"AIRFLOW SEAL"`, `"BRUSH PASS-THROUGH"`). */
  label?: string;
  /** Render `#10-32` Torx mounting screws. @default true */
  mounted?: boolean;
  /** Optional custom anodized filler-plate finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

export function BlankPanel({
  variant = 'solid',
  formFactor = 'rack-19in',
  u = 1,
  label,
  mounted = true,
  surfaceColor,
  idPrefix,
  className,
  style,
  ...divProps
}: BlankPanelProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const rawId = useId();
  const localUid = sanitizeSvgId(rawId, idPrefix);
  const uid = rackSlot && !surfaceColor ? rackSlot.uid : localUid;

  const bodyW =
    formFactor === 'rack-10in'
      ? CAD.bodyWidth['rack-10in']
      : CAD.bodyWidth['rack-19in'];
  const totalW = CAD.earWidth * 2 + bodyW;
  const { slotHeight, bezelY, bezelHeight } = getRackVerticalMetrics(u);

  const interior = (
    <>
      <EiaRackEarSvg uid={uid} x={0} u={u} mounted={mounted} />
      <EiaRackEarSvg
        uid={uid}
        x={totalW - CAD.earWidth}
        u={u}
        mounted={mounted}
      />

      <rect
        x={CAD.earWidth}
        y={bezelY}
        width={bodyW}
        height={bezelHeight}
        rx="2.5"
        fill={`url(#${uid}-chassis)`}
        stroke={HW_STROKE}
        strokeWidth="1.35"
      />
      <line
        x1={CAD.earWidth + 2}
        y1={bezelY + 1.5}
        x2={CAD.earWidth + bodyW - 2}
        y2={bezelY + 1.5}
        stroke={HW_BEVEL}
        strokeWidth="1"
      />

      {variant === 'vented' && (
        <rect
          x={CAD.earWidth + 16}
          y={bezelY + 10}
          width={bodyW - 32}
          height={bezelHeight - 20}
          rx="2.5"
          fill={`url(#${uid}-vent)`}
          stroke="#09090b"
          strokeWidth="1"
        />
      )}

      {variant === 'brush' && (
        <g>
          <rect
            x={CAD.earWidth + 24}
            y={bezelY + 16}
            width={bodyW - 48}
            height={bezelHeight - 32}
            rx="3"
            fill="#070709"
            stroke={HW_STROKE}
            strokeWidth="1.2"
          />
          {/* Top & bottom high-density nylon brush bristles + center seam */}
          <rect
            x={CAD.earWidth + 26}
            y={bezelY + 18}
            width={bodyW - 52}
            height={(bezelHeight - 38) / 2}
            fill="#141419"
          />
          <rect
            x={CAD.earWidth + 26}
            y={bezelY + bezelHeight / 2 + 1}
            width={bodyW - 52}
            height={(bezelHeight - 38) / 2}
            fill="#141419"
          />
          <line
            x1={CAD.earWidth + 26}
            y1={bezelY + bezelHeight / 2}
            x2={CAD.earWidth + bodyW - 26}
            y2={bezelY + bezelHeight / 2}
            stroke="#000000"
            strokeWidth="2.2"
          />
        </g>
      )}

      {label && (
        <text
          x={CAD.earWidth + bodyW - 14}
          y={bezelY + 14}
          textAnchor="end"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '8px',
            letterSpacing: '0.04em',
            fill: 'var(--muted-foreground)',
          }}
        >
          {label}
        </text>
      )}
    </>
  );

  if (rackSlot) {
    if (
      rackSlot.mountFace !== 'both' &&
      rackSlot.mountFace !== rackSlot.activeFace
    ) {
      return null;
    }
    return (
      <g
        transform={`translate(${rackSlot.x}, ${rackSlot.y})`}
        data-blank-panel=""
        data-variant={variant}
        style={getHardwareCssVars(surfaceColor)}
      >
        {surfaceColor && (
          <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        )}
        {interior}
      </g>
    );
  }

  return (
    <div
      {...divProps}
      style={getHardwareCssVars(surfaceColor, style)}
      className={cn('w-full select-none', className)}
    >
      <svg
        viewBox={`0 0 ${totalW} ${slotHeight}`}
        data-blank-panel=""
        data-variant={variant}
        data-u-height={u}
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label={`${u}U ${variant} rack panel`}
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        {interior}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* <RackSlot /> & <RackElevation /> (42U / 12U / 10" Cabinet + Raceway Router)*/
/* -------------------------------------------------------------------------- */

export interface RackSlotProps {
  /** Device identifier used by `from="deviceId:portId"` cable endpoints (`"sw-01"`, `"pp-01"`, `"fw-01"`). */
  id?: string;
  /** Lowest rack unit occupied (`1..units`; e.g. a `2U` server at `u={3}` spans `U3..U4`). */
  u: number;
  /** Linear height in rack units (`1..4`). @default 1 */
  height?: RackUnitHeight;
  /** Mounting rail plane (`"front"`, `"back"`, or `"both"` full-depth). @default "both" */
  mountFace?: 'front' | 'back' | 'both';
  /** Horizontal width slot (`"full"` or `"left" | "right"` twin half-rack shelf). @default "full" */
  slot?: 'full' | 'left' | 'right';
  /** Optional device label for hover/audit. */
  label?: string;
  children: React.ReactNode;
}

/** Declarative U-position wrapper used inside `<RackElevation />`. */
export function RackSlot({ children }: RackSlotProps) {
  return <>{children}</>;
}

export interface RackCableRun {
  /** Optional cable ID. */
  id?: string;
  /** Exact port endpoint (`"pp-01:02"`, `"sw-01:S1"`, `"fw-01:S1"`) snapping directly to `PortAnchorMap` bore centers. */
  from?: string;
  /** Exact destination port endpoint (`"sw-01:4"`, `"fw-02:S1"`, `"nas-01:PSU1"`). */
  to?: string;
  /** Origin lowest U slot (`1..units`; optional when `from="deviceId:port"` is used). */
  fromU?: number;
  /** 1-based origin port column index (`1..fromTotalPorts`). @default 1 */
  fromPort?: number;
  /** Total horizontal columns across origin faceplate (used when `from` anchor map is unavailable). @default 24 */
  fromTotalPorts?: number;
  /** Human-readable endpoint label (`"core-sw:S1"`, `"patch-a:01"`; defaults to `from`). */
  fromLabel?: string;
  /** Destination lowest U slot (`1..units`; optional when `to="deviceId:port"` is used). */
  toU?: number;
  /** 1-based destination port column index (`1..toTotalPorts`). @default 1 */
  toPort?: number;
  /** Total horizontal columns across destination faceplate. @default 24 */
  toTotalPorts?: number;
  /** Human-readable destination label (`"fw-01:S1"`, `"truenas:psu1"`; defaults to `to`). */
  toLabel?: string;
  /** Physical media kind (`"copper"`, `"fiber"`, `"dac"`, `"power"`). @default "copper" */
  kind?: 'copper' | 'fiber' | 'dac' | 'power';
  /** Plane on which this cord runs (defaults to `"back"` for `"power"`, `"front"` for data). */
  face?: HardwareFace;
  /** Vertical finger-duct routing side (`"auto"`, `"left"`, `"right"`). @default "auto" */
  duct?: 'auto' | 'left' | 'right';
  /** Line rate / gauge (`"10G DAC"`, `"2.5G Cat6A"`, `"C13 14AWG"`). */
  speed?: string;
  /** VLAN or circuit note (`"VLAN 10,20"`, `"UPS-A"`). */
  vlan?: string | number;
  /** OKLCH signal hex override. */
  color?: string;
}

export type RackCableLayerFilter = 'all' | 'data' | 'power';

export interface RackElevationProps extends React.ComponentProps<'div'> {
  /** Architectural cabinet title (`"RK-01 · CORE MDF"`, `"MINI-8U"`). @default "RK-01 · MDF CABINET" */
  name?: string;
  /** Total vertical rack capacity in U (`4..48`). @default 12 */
  units?: number;
  /** Cabinet width standard (`"rack-19in"` `482.6mm` or `"rack-10in"` `254mm` mini-rack). @default "rack-19in" */
  formFactor?: 'rack-19in' | 'rack-10in';
  /** U-ruler direction (`"bottom-up"` EIA-310 U1 at bottom, or `"top-down"`). @default "bottom-up" */
  numbering?: 'bottom-up' | 'top-down';
  /** Controlled active viewing face (`"front" | "back"`). */
  face?: HardwareFace;
  /** Initial viewing face when uncontrolled. @default "front" */
  defaultFace?: HardwareFace;
  /** Fired when user toggles `Front ⇄ Back`. */
  onFaceChange?: (face: HardwareFace) => void;
  /** Controlled cable filter (`"all" | "data" | "power"`). */
  cableLayer?: RackCableLayerFilter;
  /** Initial cable filter when uncontrolled. @default "all" */
  defaultCableLayer?: RackCableLayerFilter;
  /** Bus-bundled orthogonal raceway patch-cord & power-whip definitions. */
  cables?: readonly RackCableRun[];
  /** Render vertical cable-management finger ducts flanking the EIA rails. @default true */
  ducts?: boolean;
  /** Render interactive HTML `Front ⇄ Back` & `Data | Power` header bar above cabinet. @default true */
  controls?: boolean;
  /** Show 1-line cable/rack telemetry footer beneath cabinet. @default true */
  telemetry?: boolean;
  /** Optional custom anodized finish hex/CSS color inherited by all mounted units in the cabinet. */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

const CABLE_KIND_COLOR: Record<NonNullable<RackCableRun['kind']>, string> = {
  copper: '#58a9e9',
  fiber: '#19A9B8',
  dac: '#4cbc64',
  power: '#f2af54',
};

interface RoutedCablePath {
  id: string;
  cable: RackCableRun;
  color: string;
  d: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

/**
 * EIA-310 `19"` & `10"` `<RackElevation />` Cabinet Assembly (`4U..48U`).
 * Mounts any combination of Marrow rack appliances inside **one unified vector `<svg>`**
 * with linear `96u × U` square-hole cage-nut posts, twin half-rack U shelves,
 * `Front ⇄ Back` plane switching, and non-overlapping orthogonal finger-duct cable routing.
 */
export function RackElevation({
  name = 'RK-01 · MDF CABINET',
  units = 12,
  formFactor = 'rack-19in',
  numbering = 'bottom-up',
  face: controlledFace,
  defaultFace = 'front',
  onFaceChange,
  cableLayer: controlledLayer,
  defaultCableLayer = 'all',
  cables = [],
  ducts = true,
  controls = true,
  telemetry = true,
  surfaceColor,
  idPrefix,
  children,
  className,
  style,
  ...divProps
}: RackElevationProps) {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId, idPrefix);

  const [uncontrolledFace, setUncontrolledFace] =
    useState<HardwareFace>(defaultFace);
  const [uncontrolledLayer, setUncontrolledLayer] =
    useState<RackCableLayerFilter>(defaultCableLayer);
  const activeFace = controlledFace ?? uncontrolledFace;
  const activeLayer = controlledLayer ?? uncontrolledLayer;

  const setFace = (next: HardwareFace) => {
    if (controlledFace === undefined) setUncontrolledFace(next);
    onFaceChange?.(next);
  };

  const totalUnits = Math.max(2, Math.min(48, Math.round(units)));
  const is10Inch = formFactor === 'rack-10in';
  const bodyW = is10Inch
    ? CAD.bodyWidth['rack-10in'] // 512u
    : CAD.bodyWidth['rack-19in']; // 1024u
  const equipW = CAD.earWidth * 2 + bodyW; // 608u or 1120u

  const rulerW = 54;
  const wallW = 14;
  const ductW = ducts ? (is10Inch ? 58 : 78) : 10;
  const topCrownH = 44;
  const bottomPlinthH = 38;

  const cabX = rulerW;
  const rackX = cabX + wallW + ductW;
  const cabW = wallW * 2 + ductW * 2 + equipW;
  const railTotalH = totalUnits * CAD.uPitch;
  const cabH = topCrownH + railTotalH + bottomPlinthH;
  const totalViewW = rulerW + cabW + 8;
  const totalViewH = cabH + 10;

  /** Map a `(u, height)` device range to top Y pixel in cabinet space. */
  const getSlotTopY = (uStart: number, uHeight: number) => {
    const clampedU = Math.max(1, Math.min(totalUnits, uStart));
    const topUnitIndex =
      numbering === 'bottom-up'
        ? totalUnits - (clampedU + uHeight - 1)
        : clampedU - 1;
    return topCrownH + Math.max(0, topUnitIndex) * CAD.uPitch;
  };

  // Extract <RackSlot /> children + build cabinet-space PortAnchorMap for `from="deviceId:port"` snapping
  const { slots, deviceAnchors, slotByDeviceId } = useMemo(() => {
    const list: Array<{
      key: React.Key;
      id?: string;
      u: number;
      height: RackUnitHeight;
      mountFace: 'front' | 'back' | 'both';
      slot: 'full' | 'left' | 'right';
      label?: string;
      content: React.ReactNode;
    }> = [];

    const anchorsByKey = new Map<string, { x: number; y: number; u: number; height: RackUnitHeight }>();
    const byId = new Map<string, { u: number; height: RackUnitHeight; slot: 'full' | 'left' | 'right' }>();

    flattenElementChildren(children).forEach((child, idx) => {
      const p = child.props as Partial<RackSlotProps>;
      if (typeof p.u !== 'number') return;
      const h = Math.max(1, Math.min(4, p.height ?? 1)) as RackUnitHeight;
      const slotSide = p.slot ?? 'full';
      const devId = p.id ?? p.label;

      list.push({
        key: child.key ?? `u-${p.u}-${slotSide}-${idx}`,
        id: devId,
        u: p.u,
        height: h,
        mountFace: p.mountFace ?? 'both',
        slot: slotSide,
        label: p.label,
        content: p.children,
      });

      if (!devId) return;
      byId.set(devId.toLowerCase(), { u: p.u, height: h, slot: slotSide });

      const slotTopY = getSlotTopY(p.u, h);
      const slotLeftX =
        !is10Inch && slotSide === 'right'
          ? rackX +
            CAD.earWidth +
            CAD.bodyWidth['rack-19in-half'] +
            CAD.halfRackJoinerWidth
          : rackX;
      const earShift = !is10Inch && slotSide === 'right' ? -CAD.earWidth : 0;

      const innerEl = React.Children.toArray(p.children).find(
        React.isValidElement,
      ) as React.ReactElement<Record<string, unknown>> | undefined;

      let localAnchors: PortAnchorMap | null = null;
      if (innerEl) {
        if (innerEl.type === PatchPanel) {
          const panelSlots = (innerEl.props.slots as 12 | 24 | 48 | undefined) ?? 24;
          localAnchors = resolvePatchPanelGeometry(panelSlots).anchors;
        } else if (innerEl.type === SwitchUnit) {
          localAnchors = resolveSwitchPortAnchors(
            innerEl.props as Parameters<typeof resolveSwitchPortAnchors>[0],
          );
        } else if (innerEl.type === FirewallUnit) {
          localAnchors = resolveFirewallPortAnchors(
            (innerEl.props.preset as Parameters<typeof resolveFirewallPortAnchors>[0]) ??
              'enterprise-1u-ha',
          );
        }
      }

      if (localAnchors) {
        for (const [portId, anc] of Object.entries(localAnchors)) {
          const cabXCoord = slotLeftX + anc.x + earShift;
          const cabYCoord = slotTopY + anc.y;
          const normDev = devId.toLowerCase();
          const normPort = portId.toLowerCase();
          anchorsByKey.set(`${normDev}:${normPort}`, {
            x: cabXCoord,
            y: cabYCoord,
            u: p.u,
            height: h,
          });
          // Also register numeric alias without leading zero (e.g. "pp-01:2" == "pp-01:02")
          const stripped = normPort.replace(/^0+/, '');
          if (stripped && stripped !== normPort) {
            anchorsByKey.set(`${normDev}:${stripped}`, {
              x: cabXCoord,
              y: cabYCoord,
              u: p.u,
              height: h,
            });
          }
        }
      }
    });

    return { slots: list, deviceAnchors: anchorsByKey, slotByDeviceId: byId };
  }, [children, is10Inch, rackX, totalUnits, numbering]);

  // Identify U rows that mount half-rack appliances so we draw the 16u center joiner coupling bracket
  const halfRackJoinerRows = useMemo(() => {
    const uSet = new Set<number>();
    for (const s of slots) {
      if (
        !is10Inch &&
        (s.slot === 'left' || s.slot === 'right') &&
        (s.mountFace === 'both' || s.mountFace === activeFace)
      ) {
        uSet.add(s.u);
      }
    }
    return [...uSet];
  }, [slots, is10Inch, activeFace]);

  // Compute occupied U count on active face
  const occupiedUSet = useMemo(() => {
    const used = new Set<number>();
    for (const s of slots) {
      if (s.mountFace === 'both' || s.mountFace === activeFace) {
        for (let k = 0; k < s.height; k++) used.add(s.u + k);
      }
    }
    return used;
  }, [slots, activeFace]);

  const hasPowerCables = useMemo(
    () => cables.some((c) => c.kind === 'power'),
    [cables],
  );

  // Bus-bundled Orthogonal Finger-Duct Cable Router (1D interval track coloring)
  const routedCables = useMemo<RoutedCablePath[]>(() => {
    const visible = cables.filter((c) => {
      const cFace = c.face ?? (c.kind === 'power' ? 'back' : 'front');
      if (cFace !== activeFace) return false;
      if (activeLayer === 'data' && c.kind === 'power') return false;
      if (activeLayer === 'power' && c.kind !== 'power') return false;
      return true;
    });

    const portXFor = (port = 1, total = 24) => {
      const pad = 64;
      const usable = Math.max(80, bodyW - pad * 2);
      const ratio = total <= 1 ? 0.5 : (Math.max(1, Math.min(total, port)) - 0.5) / total;
      return rackX + CAD.earWidth + pad + ratio * usable;
    };

    const leftTrackEnds: number[] = [];
    const rightTrackEnds: number[] = [];
    const midX = rackX + equipW / 2;

    const allocTrack = (tracks: number[], yMin: number, yMax: number) => {
      for (let t = 0; t < tracks.length; t++) {
        if (tracks[t]! < yMin - 4) {
          tracks[t] = yMax;
          return t;
        }
      }
      tracks.push(yMax);
      return tracks.length - 1;
    };

    const resolveEndpoint = (
      refStr: string | undefined,
      fallbackU = 1,
      fallbackPort = 1,
      fallbackTotal = 24,
    ) => {
      if (refStr) {
        const exact = deviceAnchors.get(refStr.trim().toLowerCase());
        if (exact) {
          return {
            x: exact.x,
            y: exact.y,
            seamY: getSlotTopY(exact.u, exact.height) + exact.height * CAD.uPitch - 2,
          };
        }
        const [devPart, portPart] = refStr.split(':');
        const slotMeta = devPart
          ? slotByDeviceId.get(devPart.trim().toLowerCase())
          : undefined;
        if (slotMeta) {
          const parsedNum = Number.parseInt(
            (portPart ?? '1').replace(/[^0-9]/g, ''),
            10,
          );
          const pNum = Number.isFinite(parsedNum) && parsedNum > 0 ? parsedNum : 1;
          const slotTop = getSlotTopY(slotMeta.u, slotMeta.height);
          const halfW = CAD.bodyWidth['rack-19in-half'];
          const xBase =
            !is10Inch && slotMeta.slot === 'right'
              ? rackX + CAD.earWidth + halfW + CAD.halfRackJoinerWidth
              : rackX + CAD.earWidth;
          const spanW =
            !is10Inch && slotMeta.slot !== 'full' ? halfW : bodyW;
          const ratio = Math.min(1, Math.max(0.08, (pNum - 0.5) / 12));
          return {
            x: xBase + 36 + ratio * (spanW - 72),
            y: slotTop + (slotMeta.height * CAD.uPitch) / 2,
            seamY: slotTop + slotMeta.height * CAD.uPitch - 2,
          };
        }
      }

      const fySlot = getSlotTopY(fallbackU, 1);
      return {
        x: portXFor(fallbackPort, fallbackTotal),
        y: fySlot + CAD.uPitch / 2,
        seamY: fySlot + CAD.uPitch - 2,
      };
    };

    return visible.map((c, idx) => {
      const kind = c.kind ?? 'copper';
      const color = c.color ?? CABLE_KIND_COLOR[kind];
      const origin = resolveEndpoint(
        c.from,
        c.fromU ?? 1,
        c.fromPort ?? 1,
        c.fromTotalPorts ?? 24,
      );
      const dest = resolveEndpoint(
        c.to,
        c.toU ?? 1,
        c.toPort ?? 1,
        c.toTotalPorts ?? 24,
      );

      const fx = origin.x;
      const fy = origin.y;
      const fSeamY = origin.seamY;
      const tx = dest.x;
      const ty = dest.y;
      const tSeamY = dest.seamY;

      const side: 'left' | 'right' =
        c.duct && c.duct !== 'auto'
          ? c.duct
          : fx + tx < midX * 2
            ? 'left'
            : 'right';

      const yMin = Math.min(fSeamY, tSeamY);
      const yMax = Math.max(fSeamY, tSeamY);
      const trackIdx = allocTrack(
        side === 'left' ? leftTrackEnds : rightTrackEnds,
        yMin,
        yMax,
      );

      const maxTracks = Math.floor((ductW - 16) / 7);
      const clampedTrack = Math.max(0, trackIdx % Math.max(1, maxTracks));
      const ductX =
        side === 'left'
          ? rackX - 10 - clampedTrack * 7
          : rackX + equipW + 10 + clampedTrack * 7;

      const r = 5;
      const d =
        fSeamY === tSeamY
          ? `M ${fx} ${fy} V ${fSeamY} H ${tx} V ${ty}`
          : [
              `M ${fx} ${fy}`,
              `V ${fSeamY - r}`,
              `Q ${fx} ${fSeamY} ${fx + (ductX < fx ? -r : r)} ${fSeamY}`,
              `H ${ductX + (ductX < fx ? r : -r)}`,
              `Q ${ductX} ${fSeamY} ${ductX} ${fSeamY + (tSeamY > fSeamY ? r : -r)}`,
              `V ${tSeamY + (tSeamY > fSeamY ? -r : r)}`,
              `Q ${ductX} ${tSeamY} ${ductX + (tx > ductX ? r : -r)} ${tSeamY}`,
              `H ${tx + (tx > ductX ? -r : r)}`,
              `Q ${tx} ${tSeamY} ${tx} ${tSeamY - r}`,
              `V ${ty}`,
            ].join(' ');

      return {
        id: c.id ?? `cord-${idx}`,
        cable: c,
        color,
        d,
        fromX: fx,
        fromY: fy,
        toX: tx,
        toY: ty,
      };
    });
  }, [
    cables,
    activeFace,
    activeLayer,
    bodyW,
    rackX,
    equipW,
    ductW,
    totalUnits,
    numbering,
    deviceAnchors,
    slotByDeviceId,
    is10Inch,
  ]);

  const [hoveredCableId, setHoveredCableId] = useState<string | null>(null);
  const [pinnedCableId, setPinnedCableId] = useState<string | null>(null);
  const activeCableId = hoveredCableId ?? pinnedCableId ?? routedCables[0]?.id ?? null;
  const focusedCable =
    routedCables.find((rc) => rc.id === activeCableId) ?? null;

  const uRowNumbers = useMemo(
    () =>
      Array.from({ length: totalUnits }, (_, rIdx) =>
        numbering === 'bottom-up' ? totalUnits - rIdx : rIdx + 1,
      ),
    [totalUnits, numbering],
  );

  const singleUnitEarHoles = getEia310EarHoles(1);

  return (
    <div
      {...divProps}
      style={getHardwareCssVars(surfaceColor, style)}
      onMouseLeave={() => setHoveredCableId(null)}
      className={cn(
        'flex w-full flex-col gap-3 font-sans select-none',
        is10Inch ? 'max-w-xl' : 'max-w-5xl',
        className,
      )}
    >
      {/* Clean base-rhea Cabinet Toolbar (Front ⇄ Back & Data | Power Switchers) */}
      {controls && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-border bg-card py-1.5 pr-1.5 pl-3.5 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="font-mono font-semibold text-foreground">
              {name}
            </span>
            <span className="rounded-lg bg-muted px-2 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
              {is10Inch ? '10"' : '19"'} · {occupiedUSet.size}/{totalUnits}U
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {hasPowerCables && (
              <div
                role="group"
                aria-label="Cable layer filter"
                className="inline-flex h-7 items-center gap-0.5 rounded-xl bg-muted p-[3px] text-muted-foreground"
              >
                {(['all', 'data', 'power'] as const).map((layer) => (
                  <button
                    key={layer}
                    type="button"
                    onClick={() => {
                      if (controlledLayer === undefined) {
                        setUncontrolledLayer(layer);
                      }
                    }}
                    className={cn(
                      'inline-flex h-full items-center justify-center rounded-lg border border-transparent px-2.5 text-xs font-medium capitalize transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                      activeLayer === layer
                        ? 'bg-background text-foreground shadow-2xs dark:border-input dark:bg-input/30'
                        : 'text-foreground/60 hover:text-foreground dark:text-muted-foreground dark:hover:text-foreground',
                    )}
                  >
                    {layer}
                  </button>
                ))}
              </div>
            )}

            <div
              role="group"
              aria-label="Rack elevation face"
              className="inline-flex h-7 items-center gap-0.5 rounded-xl bg-muted p-[3px] text-muted-foreground"
            >
              {(['front', 'back'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFace(f)}
                  className={cn(
                    'inline-flex h-full items-center justify-center gap-1.5 rounded-lg border border-transparent px-2.5 text-xs font-medium capitalize transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                    activeFace === f
                      ? 'bg-background text-foreground shadow-2xs dark:border-input dark:bg-input/30'
                      : 'text-foreground/60 hover:text-foreground dark:text-muted-foreground dark:hover:text-foreground',
                  )}
                >
                  {activeFace === f && (
                    <ArrowsClockwiseIcon className="size-3 text-muted-foreground" />
                  )}
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Unified Single-SVG Architectural Rack Cabinet Blueprint */}
      <svg
        viewBox={`0 0 ${totalViewW} ${totalViewH}`}
        data-rack-elevation=""
        data-form-factor={formFactor}
        data-face={activeFace}
        data-units={totalUnits}
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label={`${name} ${totalUnits}U ${formFactor} (${activeFace} elevation)`}
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />

        {/* Outer Heavy-Gauge Rolled-Steel Cabinet Enclosure */}
        <rect
          x={cabX}
          y="2"
          width={cabW}
          height={cabH}
          rx="8"
          fill={`url(#${uid}-chassis)`}
          stroke={HW_STROKE}
          strokeWidth="1.6"
        />
        <line
          x1={cabX + 8}
          y1="3.6"
          x2={cabX + cabW - 8}
          y2="3.6"
          stroke={HW_BEVEL}
          strokeWidth="1.1"
        />

        {/* Top Cabinet Vented Header Crown & Laser-Etched Plaque */}
        <rect
          x={cabX + wallW}
          y="10"
          width={cabW - wallW * 2}
          height={topCrownH - 14}
          rx="4"
          fill="#0b0b0f"
          stroke={HW_STROKE}
          strokeWidth="1.1"
        />
        <text
          x={cabX + wallW + 14}
          y="29"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.05em',
            fill: '#f4f4f5',
          }}
        >
          {name}
        </text>
        <text
          x={cabX + cabW - wallW - 14}
          y="29"
          textAnchor="end"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '10.5px',
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            fill: '#19A9B8',
          }}
        >
          {is10Inch ? '10" EIA' : '19" EIA-310-E'} · {totalUnits}U ·{' '}
          {activeFace.toUpperCase()}
        </text>

        {/* Deep Dark Rear Cabinet Interior Cavity */}
        <rect
          x={cabX + wallW}
          y={topCrownH}
          width={cabW - wallW * 2}
          height={railTotalH}
          fill="#070709"
          stroke="#1c1c24"
          strokeWidth="1.2"
        />

        {/* Left & Right Vertical Finger-Duct Cable Management Raceways */}
        {ducts && (
          <g data-rack-ducts="">
            <rect
              x={cabX + wallW + 3}
              y={topCrownH + 2}
              width={ductW - 8}
              height={railTotalH - 4}
              rx="3"
              fill="#0c0c10"
              stroke={HW_STROKE_SUBTLE}
              strokeWidth="1"
            />
            <rect
              x={rackX + equipW + 5}
              y={topCrownH + 2}
              width={ductW - 8}
              height={railTotalH - 4}
              rx="3"
              fill="#0c0c10"
              stroke={HW_STROKE_SUBTLE}
              strokeWidth="1"
            />
            {/* Molded horizontal finger-duct comb teeth every 1U */}
            {uRowNumbers.map((_, rIdx) => {
              const fy = topCrownH + rIdx * CAD.uPitch + CAD.uPitch / 2 - 4;
              return (
                <g key={rIdx}>
                  <rect
                    x={rackX - 8}
                    y={fy}
                    width="6"
                    height="8"
                    rx="1"
                    fill="#1d1d24"
                  />
                  <rect
                    x={rackX + equipW + 2}
                    y={fy}
                    width="6"
                    height="8"
                    rx="1"
                    fill="#1d1d24"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Vertical EIA-310 Square-Hole Cage-Nut Mounting Posts + External Tabular U-Ruler */}
        <g data-rack-rails="">
          <rect
            x={rackX}
            y={topCrownH}
            width={CAD.earWidth}
            height={railTotalH}
            fill="#141419"
            stroke="#272730"
            strokeWidth="1"
          />
          <rect
            x={rackX + equipW - CAD.earWidth}
            y={topCrownH}
            width={CAD.earWidth}
            height={railTotalH}
            fill="#141419"
            stroke="#272730"
            strokeWidth="1"
          />

          {uRowNumbers.map((uNum, rIdx) => {
            const rowTop = topCrownH + rIdx * CAD.uPitch;
            const padU = `U${String(uNum).padStart(2, '0')}`;
            return (
              <g key={uNum}>
                {/* External U-Ruler tick & tabular label */}
                <line
                  x1={cabX - 7}
                  y1={rowTop}
                  x2={cabX - 1}
                  y2={rowTop}
                  stroke={HW_STROKE}
                  strokeWidth="1.1"
                />
                <text
                  x={cabX - 10}
                  y={rowTop + CAD.uPitch / 2 + 4}
                  textAnchor="end"
                  style={{
                    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                    fontSize: '11px',
                    fontWeight: occupiedUSet.has(uNum) ? 700 : 500,
                    fontVariantNumeric: 'tabular-nums',
                    fill: occupiedUSet.has(uNum)
                      ? 'var(--foreground)'
                      : 'var(--muted-foreground)',
                  }}
                >
                  {padU}
                </text>

                {/* Horizontal 1U dashed aperture guide line */}
                {rIdx > 0 && (
                  <line
                    x1={rackX}
                    y1={rowTop}
                    x2={rackX + equipW}
                    y2={rowTop}
                    stroke="#1f1f27"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                )}

                {/* Asymmetric EIA-310 [14, 48, 82] square M6 cage-nut holes on open rail posts */}
                {singleUnitEarHoles.map((hole, hIdx) => (
                  <g key={hIdx}>
                    <rect
                      x={rackX + CAD.earWidth / 2 - 4.5}
                      y={rowTop + hole.y - 4.5}
                      width="9"
                      height="9"
                      rx="1.2"
                      fill="#050507"
                      stroke="#2e2e38"
                      strokeWidth="0.85"
                    />
                    <rect
                      x={rackX + equipW - CAD.earWidth / 2 - 4.5}
                      y={rowTop + hole.y - 4.5}
                      width="9"
                      height="9"
                      rx="1.2"
                      fill="#050507"
                      stroke="#2e2e38"
                      strokeWidth="0.85"
                    />
                  </g>
                ))}
              </g>
            );
          })}
        </g>

        {/* Center 16u Machined Joiner Coupling Brackets for Twin Half-Rack Shelves */}
        {halfRackJoinerRows.map((uNum) => {
          const slotY = getSlotTopY(uNum, 1);
          const jx =
            rackX + CAD.earWidth + CAD.bodyWidth['rack-19in-half'];
          return (
            <g key={`joiner-${uNum}`}>
              <rect
                x={jx}
                y={slotY + 3}
                width={CAD.halfRackJoinerWidth}
                height={CAD.uPitch - 6}
                rx="1.5"
                fill={`url(#${uid}-metal)`}
                stroke="#09090b"
                strokeWidth="1"
              />
              {[slotY + 18, slotY + CAD.uPitch - 18].map((cy, idx) => (
                <circle
                  key={idx}
                  cx={jx + CAD.halfRackJoinerWidth / 2}
                  cy={cy}
                  r="2.5"
                  fill="#1f1f25"
                  stroke="#09090b"
                  strokeWidth="0.7"
                />
              ))}
            </g>
          );
        })}

        {/* Mounted Rack Equipment (<SwitchUnit />, <PatchPanel />, <FirewallUnit />, <ServerUnit />, <UpsUnit />, etc.) */}
        <g data-rack-equipment="">
          {slots.map((item) => {
            const slotY = getSlotTopY(item.u, item.height);
            const slotX =
              !is10Inch && item.slot === 'right'
                ? rackX +
                  CAD.earWidth +
                  CAD.bodyWidth['rack-19in-half'] +
                  CAD.halfRackJoinerWidth
                : rackX;
            return (
              <RackCabinetSlotContext.Provider
                key={item.key}
                value={{
                  uid,
                  x: slotX,
                  y: slotY,
                  uHeight: item.height,
                  activeFace,
                  mountFace: item.mountFace,
                  slot: is10Inch ? 'full' : item.slot,
                }}
              >
                {item.content}
              </RackCabinetSlotContext.Provider>
            );
          })}
        </g>

        {/* Bus-Bundled Orthogonal Raceway Patch Cords & Power Whips Overlay */}
        {routedCables.length > 0 && (
          <g data-rack-cables="">
            {routedCables.map((rc, idx) => {
              const isFocused = activeCableId === rc.id;
              const isPinned = pinnedCableId === rc.id;
              const dimmed =
                Boolean(hoveredCableId || pinnedCableId) && !isFocused;
              return (
                <g
                  key={rc.id}
                  role="button"
                  tabIndex={idx === 0 ? 0 : -1}
                  aria-pressed={isPinned}
                  aria-label={`Cable ${rc.cable.fromLabel ?? rc.cable.from ?? 'origin'} to ${rc.cable.toLabel ?? rc.cable.to ?? 'destination'}`}
                  onMouseEnter={() => setHoveredCableId(rc.id)}
                  onFocus={() => setHoveredCableId(rc.id)}
                  onClick={() =>
                    setPinnedCableId((prev) =>
                      prev === rc.id ? null : rc.id,
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPinnedCableId((prev) =>
                        prev === rc.id ? null : rc.id,
                      );
                    }
                  }}
                  className="cursor-pointer outline-none"
                  style={{ opacity: dimmed ? 0.32 : 0.95 }}
                >
                  {/* Dark outer jacket halo so crossing vertical/horizontal boots stay razor-legible */}
                  <path
                    d={rc.d}
                    fill="none"
                    stroke="#070709"
                    strokeWidth={isFocused ? 5.6 : 4.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={rc.d}
                    fill="none"
                    stroke={rc.color}
                    strokeWidth={isFocused ? 3.2 : 2.1}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Molded strain-relief plug boots at both port bores */}
                  <circle
                    cx={rc.fromX}
                    cy={rc.fromY}
                    r={isFocused ? 4.2 : 3.1}
                    fill={rc.color}
                    stroke="#070709"
                    strokeWidth="1.1"
                  />
                  <circle
                    cx={rc.toX}
                    cy={rc.toY}
                    r={isFocused ? 4.2 : 3.1}
                    fill={rc.color}
                    stroke="#070709"
                    strokeWidth="1.1"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Bottom Heavy Steel Plinth & Leveling Feet */}
        <rect
          x={cabX + 26}
          y={cabH + 2}
          width="48"
          height="7"
          rx="2.5"
          fill="#141419"
          stroke="#09090b"
          strokeWidth="1"
        />
        <rect
          x={cabX + cabW - 74}
          y={cabH + 2}
          width="48"
          height="7"
          rx="2.5"
          fill="#141419"
          stroke="#09090b"
          strokeWidth="1"
        />
      </svg>

      {/* Progressive-Disclosure 1-Line Cable & Cabinet Telemetry Bar */}
      {telemetry && focusedCable && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 text-xs text-card-foreground">
          <div className="flex items-center gap-2 min-w-0">
            {pinnedCableId === focusedCable.id && (
              <PushPinSimpleIcon
                weight="fill"
                className="size-3 shrink-0 text-foreground"
              />
            )}
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: focusedCable.color }}
            />
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {focusedCable.cable.fromLabel ?? focusedCable.cable.from}
            </span>
            <ArrowRightIcon className="size-3 shrink-0 text-muted-foreground" />
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {focusedCable.cable.toLabel ?? focusedCable.cable.to}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
            {focusedCable.cable.speed && (
              <span className="rounded-lg bg-muted px-1.5 py-0.5 text-foreground">
                {focusedCable.cable.speed}
              </span>
            )}
            {focusedCable.cable.vlan !== undefined && (
              <span>VLAN {focusedCable.cable.vlan}</span>
            )}
            <span className="uppercase">{focusedCable.cable.kind ?? 'copper'}</span>
          </div>
        </div>
      )}
    </div>
  );
}
