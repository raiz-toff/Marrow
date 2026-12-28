'use client';

import React, { useContext, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  LightningIcon,
  PushPinSimpleIcon,
} from '@phosphor-icons/react';
import { cn, type DeviceStatus, type LinkMode } from '../lib/utils.js';
import {
  CAD,
  EiaRackEarSvg,
  HW_BEVEL,
  HW_STROKE,
  HardwareCadDefs,
  RackCabinetSlotContext,
  getHardwareCssVars,
  getRackVerticalMetrics,
  sanitizeSvgId,
  type PortAnchorMap,
  type RackUnitHeight,
} from './hardware-defs.js';
import {
  BlankKeystoneSvg,
  MountedPortSlotSvg,
  extractElementPortSpec,
  type BasePortProps,
  type PortSpecConfig,
  type PortVlanPip,
} from './port-cassette.js';
import { RJ45_PORT_SPEC } from './rj45-port.js';
import { SFP_PORT_SPEC } from './sfp-port.js';
import { PON_PORT_SPEC } from './pon-port.js';
import { CONSOLE_PORT_SPEC } from './console-port.js';
import { USB_C_PORT_SPEC } from './usb-c-port.js';
import { WIRELESS_PORT_SPEC } from './wireless-port.js';

export type KeystoneMedia =
  | 'rj45'
  | 'pon'
  | 'sfp'
  | 'sfp+'
  | 'console'
  | 'usb-c'
  | 'wireless'
  | 'blank';

export interface PatchPanelSlotAssignment {
  /** 1-based physical panel slot number (`1..slots`). */
  slot: number;
  /** Keystone module type snapped into this cutout. @default "rj45" */
  media?: KeystoneMedia;
  /** Custom silkscreen override (defaults to zero-padded slot `"01"`..`"48"`). */
  label?: string;
  /** Patch circuit destination device (e.g. `"pve-01"`, `"ap-living"`). */
  peer?: string;
  /** Destination interface or wall-jack drop ID (e.g. `"eth0"`, `"DROP-204"`). */
  peerPort?: string;
  /** Link mode (`"access"`, `"trunk"`, `"routed"`). */
  mode?: LinkMode;
  /** Primary VLAN ID. */
  vlan?: number | string;
  /** Keystone color designation hex. */
  color?: string;
  /** Segmented trunk VLANs. */
  vlans?: readonly (PortVlanPip | string)[];
  /** Operational link status. @default "up" */
  status?: DeviceStatus;
  /** Line rate / category rating (e.g. `"10G"`, `"2.5G"`, `"Cat6A"`). */
  speed?: string;
  /** PoE delivery state. */
  poe?: boolean | 'af' | 'at' | 'bt';
  /** Set `false` when keystone is installed but no front patch cord is plugged in. @default true */
  connected?: boolean;
}

export interface PatchPanelProps extends React.ComponentProps<'div'> {
  /** Laser-etched panel identifier on the left faceplate shoulder (e.g. `"PP-01"`). @default "PP-01" */
  name?: string;
  /** Hardware spec stamp under panel name (e.g. `"CAT6A"`, `"HYBRID"`). @default "CAT6A" */
  spec?: string;
  /** Total keystone cutouts (`12` `10"` mini-rack `1U`, `24` `19"` `1U`, or `48` `19"` `2U`). @default 24 */
  slots?: 12 | 24 | 48;
  /** Sparse slot assignments (`1..slots`). Unassigned slots render blank keystone dust covers when `unloaded` is true, else idle RJ45s. */
  ports?: readonly PatchPanelSlotAssignment[];
  /** Render unassigned slots as snap-in blank keystone dust covers (`true`) or unpatched RJ45 jacks (`false`). @default true */
  unloaded?: boolean;
  /** Render `#10-32` rack-rail mounting screws inside the EIA ear slots. @default true */
  mounted?: boolean;
  /** Show 1-line live circuit telemetry bar beneath the panel when inspecting a port. @default true */
  telemetry?: boolean;
  /** Optional custom anodized panel finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Optional deterministic SVG `<defs>` ID prefix for headless SSR. */
  idPrefix?: string;
  /** Fired when a populated keystone port is clicked. */
  onSelectSlot?: (slot: PatchPanelSlotAssignment) => void;
}

interface ResolvedPanelCell {
  slot: number;
  padSlot: string;
  blank: boolean;
  portSpec: PortSpecConfig;
  portProps: BasePortProps;
  assignment: PatchPanelSlotAssignment;
}

const KEYSTONE_SPECS: Record<Exclude<KeystoneMedia, 'blank'>, PortSpecConfig> = {
  rj45: RJ45_PORT_SPEC,
  pon: PON_PORT_SPEC,
  sfp: SFP_PORT_SPEC,
  'sfp+': SFP_PORT_SPEC,
  console: CONSOLE_PORT_SPEC,
  'usb-c': USB_C_PORT_SPEC,
  wireless: WIRELESS_PORT_SPEC,
};

function formatPoe(poe: PatchPanelSlotAssignment['poe']): string | undefined {
  if (!poe) return undefined;
  if (poe === 'bt') return 'PoE++';
  if (poe === 'at') return 'PoE+';
  return 'PoE';
}

/** Compute deterministic CAD dimensions & bore center `PortAnchorMap` for `12` (`10"`), `24` (`19"` 1U), and `48` (`19"` 2U) panels. */
export function resolvePatchPanelGeometry(slots: 12 | 24 | 48 = 24) {
  const is10Inch = slots === 12;
  const rows: 1 | 2 = slots === 48 ? 2 : 1;
  const u: RackUnitHeight = rows;
  const colsPerRow = is10Inch ? 12 : 24;
  const banksPerRow = colsPerRow / 6; // 2 banks on 10", 4 banks on 19"

  const earW = CAD.earWidth; // 48u
  const bodyW = is10Inch
    ? CAD.bodyWidth['rack-10in'] // 512u (608u total)
    : CAD.bodyWidth['rack-19in']; // 1024u (1120u total)
  const totalW = earW * 2 + bodyW;

  const { slotHeight: panelH, bezelY, bezelHeight } = getRackVerticalMetrics(u);

  const slotW = is10Inch ? 34 : 36;
  const ribW = 1.5;
  const bankGap = 10;
  const bankInnerW = 6 * slotW + 5 * ribW; // 211.5u (10") or 223.5u (19")
  const allBanksW = banksPerRow * bankInnerW + (banksPerRow - 1) * bankGap;

  const shoulderLeftW = is10Inch ? 44 : 56;
  const shoulderRightW = bodyW - shoulderLeftW - allBanksW;

  // Each keystone row inside 1U (92u bezel) or 2U (188u bezel) gets 56u tall cells for crisp macro detail
  const rowH = 56;
  const rowGap = rows === 2 ? 26 : 0;
  const contentH = rows === 2 ? rowH * 2 + rowGap : rowH;
  const startY = bezelY + (bezelHeight - contentH) / 2;

  const anchors: PortAnchorMap = {};
  const slotPositions: Array<{ slot: number; rowIdx: number; colInRow: number; x: number; y: number }> = [];

  for (let rIdx = 0; rIdx < rows; rIdx++) {
    const rowY = startY + rIdx * (rowH + rowGap);
    for (let bIdx = 0; bIdx < banksPerRow; bIdx++) {
      const bankX = earW + shoulderLeftW + bIdx * (bankInnerW + bankGap);
      for (let cIdx = 0; cIdx < 6; cIdx++) {
        const colInRow = bIdx * 6 + cIdx;
        const slot = rIdx * colsPerRow + colInRow + 1;
        const cellX = bankX + cIdx * (slotW + ribW);
        slotPositions.push({ slot, rowIdx: rIdx, colInRow, x: cellX, y: rowY });
        const id = String(slot).padStart(2, '0');
        anchors[id] = {
          id,
          index: slot,
          x: cellX + slotW / 2,
          y: rowY + rowH / 2,
          media: 'rj45',
          face: 'front',
        };
      }
    }
  }

  return {
    is10Inch,
    rows,
    u,
    colsPerRow,
    banksPerRow,
    earW,
    bodyW,
    totalW,
    panelH,
    bezelY,
    bezelHeight,
    shoulderLeftW,
    shoulderRightW,
    slotW,
    ribW,
    bankGap,
    bankInnerW,
    rowH,
    rowGap,
    startY,
    slotPositions,
    anchors,
  };
}

/**
 * EIA-310 `19"` (`1120u`) & `10"` (`608u`) Rack Keystone `<PatchPanel />` (`1U` `96u` or `2U` `192u` linear pitch).
 * Pure unified SVG sheet-metal chassis with asymmetric `[14, 48, 82]` EIA-310 rack ears,
 * 6-port recessed keystone bezels, roving-`tabIndex` keyboard navigation, and 1-line telemetry.
 */
export function PatchPanel({
  name = 'PP-01',
  spec = 'CAT6A',
  slots = 24,
  ports = [],
  unloaded = true,
  mounted = true,
  telemetry = true,
  surfaceColor,
  idPrefix,
  onSelectSlot,
  children,
  className,
  style,
  ...divProps
}: PatchPanelProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const rawId = useId();
  const localUid = sanitizeSvgId(rawId, idPrefix);
  const uid = rackSlot && !surfaceColor ? rackSlot.uid : localUid;

  const childElements = useMemo(
    () =>
      React.Children.toArray(children).filter(
        React.isValidElement,
      ) as React.ReactElement<BasePortProps>[],
    [children],
  );

  const cells = useMemo<ResolvedPanelCell[]>(() => {
    const bySlot = new Map<number, PatchPanelSlotAssignment>();
    for (const p of ports) {
      if (p.slot >= 1 && p.slot <= slots) bySlot.set(p.slot, p);
    }

    const list: ResolvedPanelCell[] = [];
    for (let s = 1; s <= slots; s++) {
      const padSlot = String(s).padStart(2, '0');
      const childEl = childElements[s - 1];
      const childSpec = childEl ? extractElementPortSpec(childEl) : undefined;

      if (childEl && childSpec) {
        const cp = childEl.props;
        list.push({
          slot: s,
          padSlot,
          blank: false,
          portSpec: childSpec,
          portProps: {
            ...cp,
            label: cp.label ?? padSlot,
          },
          assignment: {
            slot: s,
            label: String(cp.label ?? padSlot),
            peer: cp.peer,
            peerPort: cp.peerPort,
            mode: cp.mode,
            color: cp.color,
            vlans: cp.vlans,
            status: cp.status,
            speed: cp.speed,
            poe: cp.poe,
            connected: cp.connected ?? true,
          },
        });
        continue;
      }

      const assigned = bySlot.get(s);
      if (assigned && assigned.media !== 'blank') {
        const mediaKey = assigned.media ?? 'rj45';
        const pSpec = KEYSTONE_SPECS[mediaKey] ?? RJ45_PORT_SPEC;
        const connected =
          assigned.connected ??
          Boolean(
            assigned.peer ||
              assigned.vlan !== undefined ||
              assigned.color ||
              assigned.vlans?.length ||
              assigned.mode ||
              assigned.poe,
          );
        list.push({
          slot: s,
          padSlot,
          blank: false,
          portSpec: pSpec,
          portProps: {
            label: assigned.label ?? padSlot,
            status: assigned.status ?? 'up',
            mode: assigned.mode,
            color: assigned.color,
            vlans: assigned.vlans,
            poe: assigned.poe,
            peer: assigned.peer,
            peerPort: assigned.peerPort,
            speed: assigned.speed,
            connected,
          },
          assignment: { ...assigned, connected },
        });
        continue;
      }

      if (!unloaded && !assigned) {
        list.push({
          slot: s,
          padSlot,
          blank: false,
          portSpec: RJ45_PORT_SPEC,
          portProps: {
            label: padSlot,
            connected: false,
          },
          assignment: { slot: s, media: 'rj45', connected: false },
        });
        continue;
      }

      list.push({
        slot: s,
        padSlot,
        blank: true,
        portSpec: RJ45_PORT_SPEC,
        portProps: { label: padSlot, connected: false },
        assignment: { slot: s, media: 'blank', connected: false },
      });
    }
    return list;
  }, [slots, ports, childElements, unloaded]);

  const populatedSlots = useMemo(
    () => cells.filter((c) => !c.blank).map((c) => c.slot),
    [cells],
  );

  const firstPopulated = useMemo(
    () =>
      (
        cells.find((c) => !c.blank && c.assignment.connected) ??
        cells.find((c) => !c.blank)
      )?.slot ?? null,
    [cells],
  );

  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [pinnedSlot, setPinnedSlot] = useState<number | null>(null);
  const [rovingSlot, setRovingSlot] = useState<number | null>(null);
  const slotNodeRefs = useRef<Map<number, SVGGElement>>(new Map());

  const activeSlotNum = hoveredSlot ?? pinnedSlot ?? rovingSlot ?? firstPopulated;
  const tabTargetSlot = rovingSlot ?? pinnedSlot ?? firstPopulated;

  const focusedCell = useMemo(
    () => cells.find((c) => c.slot === activeSlotNum) ?? null,
    [cells, activeSlotNum],
  );

  const geo = useMemo(() => resolvePatchPanelGeometry(slots), [slots]);

  const patchedCount = useMemo(
    () => cells.filter((c) => !c.blank && c.assignment.connected).length,
    [cells],
  );

  const navigateFromSlot = (
    currentSlot: number,
    dir: 'left' | 'right' | 'up' | 'down',
  ) => {
    if (populatedSlots.length === 0) return;
    let candidate = currentSlot;
    if (dir === 'up' || dir === 'down') {
      const delta = dir === 'down' ? geo.colsPerRow : -geo.colsPerRow;
      const next = currentSlot + delta;
      if (populatedSlots.includes(next)) candidate = next;
    } else {
      const idx = populatedSlots.indexOf(currentSlot);
      if (idx !== -1) {
        const nextIdx =
          dir === 'right'
            ? Math.min(populatedSlots.length - 1, idx + 1)
            : Math.max(0, idx - 1);
        candidate = populatedSlots[nextIdx]!;
      }
    }
    setRovingSlot(candidate);
    setHoveredSlot(candidate);
    slotNodeRefs.current.get(candidate)?.focus();
  };

  const panelSvgInterior = (
    <>
      <EiaRackEarSvg uid={uid} x={0} u={geo.u} mounted={mounted} />
      <EiaRackEarSvg
        uid={uid}
        x={geo.totalW - geo.earW}
        u={geo.u}
        mounted={mounted}
      />

      {/* Main Rolled-Steel Patch Panel Faceplate Body (96*U - 4 bezel height) */}
      <rect
        x={geo.earW}
        y={geo.bezelY}
        width={geo.bodyW}
        height={geo.bezelHeight}
        rx="2.5"
        fill={`url(#${uid}-chassis)`}
        stroke={HW_STROKE}
        strokeWidth="1.35"
      />
      <line
        x1={geo.earW + 2}
        y1={geo.bezelY + 1.5}
        x2={geo.earW + geo.bodyW - 2}
        y2={geo.bezelY + 1.5}
        stroke={HW_BEVEL}
        strokeWidth="1"
      />
      <line
        x1={geo.earW + 2}
        y1={geo.bezelY + geo.bezelHeight - 1.5}
        x2={geo.earW + geo.bodyW - 2}
        y2={geo.bezelY + geo.bezelHeight - 1.5}
        stroke="#000000"
        strokeOpacity="0.22"
        strokeWidth="1.15"
      />

      {/* Left Faceplate Silkscreen Branding & Spec Stamp */}
      <g transform={`translate(${geo.earW + 9}, ${geo.panelH / 2 - 8})`}>
        <text
          x="0"
          y="6"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: geo.is10Inch ? '8.5px' : '10px',
            fontWeight: 700,
            letterSpacing: '0.02em',
            fill: 'var(--foreground)',
          }}
        >
          {name}
        </text>
        <text
          x="0"
          y="17"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '7.5px',
            letterSpacing: '0.04em',
            fill: 'var(--muted-foreground)',
          }}
        >
          {spec}
        </text>
      </g>

      {/* Right Faceplate Port Count & Linear U Stamp */}
      <g
        transform={`translate(${geo.earW + geo.bodyW - 9}, ${geo.panelH / 2 - 8})`}
      >
        <text
          x="0"
          y="6"
          textAnchor="end"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '9px',
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            fill: 'var(--muted-foreground)',
          }}
        >
          {slots}P
        </text>
        <text
          x="0"
          y="17"
          textAnchor="end"
          style={{
            fontFamily: 'var(--font-mono, ui-monospace, monospace)',
            fontSize: '8px',
            fontVariantNumeric: 'tabular-nums',
            fill: 'var(--muted-foreground)',
          }}
        >
          {geo.u}U
        </text>
      </g>

      {/* 6-Port Modular Keystone Bezels */}
      {Array.from({ length: geo.rows }).map((_, rIdx) => {
        const rowY = geo.startY + rIdx * (geo.rowH + geo.rowGap);

        return Array.from({ length: geo.banksPerRow }).map((__, bIdx) => {
          const bankX =
            geo.earW +
            geo.shoulderLeftW +
            bIdx * (geo.bankInnerW + geo.bankGap);
          const startSlotIdx = rIdx * geo.colsPerRow + bIdx * 6;
          const bankCells = cells.slice(startSlotIdx, startSlotIdx + 6);

          return (
            <g key={`${rIdx}-${bIdx}`}>
              <rect
                x={bankX - 2.2}
                y={rowY - 2.2}
                width={geo.bankInnerW + 4.4}
                height={geo.rowH + 4.4}
                rx="3.2"
                fill="#09090b"
                stroke={HW_STROKE}
                strokeWidth="1.1"
              />

              {bankCells.map((cell, cIdx) => {
                const cellX = bankX + cIdx * (geo.slotW + geo.ribW);
                const isSelected = activeSlotNum === cell.slot;
                const isPinned = pinnedSlot === cell.slot;

                return (
                  <g key={cell.slot}>
                    {cIdx > 0 && (
                      <rect
                        x={cellX - geo.ribW}
                        y={rowY}
                        width={geo.ribW}
                        height={geo.rowH}
                        fill={`url(#${uid}-metal)`}
                      />
                    )}

                    {cell.blank ? (
                      <BlankKeystoneSvg
                        uid={uid}
                        x={cellX}
                        y={rowY}
                        slotWidth={geo.slotW}
                        slotHeight={geo.rowH}
                        compact
                        slotNumber={cell.padSlot}
                      />
                    ) : (
                      <MountedPortSlotSvg
                        uid={uid}
                        spec={cell.portSpec}
                        x={cellX}
                        y={rowY}
                        slotWidth={geo.slotW}
                        slotHeight={geo.rowH}
                        compact
                        props={cell.portProps}
                        selected={isSelected}
                        pinned={isPinned}
                        tabIndex={tabTargetSlot === cell.slot ? 0 : -1}
                        nodeRef={(node) => {
                          if (node) slotNodeRefs.current.set(cell.slot, node);
                          else slotNodeRefs.current.delete(cell.slot);
                        }}
                        onHover={() => {
                          setHoveredSlot(cell.slot);
                          setRovingSlot(cell.slot);
                        }}
                        onSelect={() => {
                          setPinnedSlot((prev) =>
                            prev === cell.slot ? null : cell.slot,
                          );
                          setRovingSlot(cell.slot);
                          onSelectSlot?.(cell.assignment);
                        }}
                        onNavigate={(dir) => navigateFromSlot(cell.slot, dir)}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        });
      })}
    </>
  );

  // Inside <RackElevation />: render directly as a pure SVG <g> (front keystones or rear 110-IDC punchdown bar)
  if (rackSlot) {
    if (rackSlot.activeFace === 'back') {
      return (
        <g
          transform={`translate(${rackSlot.x}, ${rackSlot.y})`}
          data-patch-panel-rear=""
          style={{ opacity: 0.72 }}
        >
          <rect
            x={geo.earW}
            y={geo.bezelY}
            width={geo.bodyW}
            height={geo.bezelHeight}
            rx="2.5"
            fill={`url(#${uid}-recess)`}
            stroke={HW_STROKE}
            strokeDasharray="6 3"
            strokeWidth="1.2"
          />
          {/* Rear horizontal steel cable-strain management bar */}
          <rect
            x={geo.earW + 18}
            y={geo.panelH / 2 - 7}
            width={geo.bodyW - 36}
            height="14"
            rx="3"
            fill={`url(#${uid}-metal)`}
            stroke="#09090b"
            strokeWidth="1"
          />
          <text
            x={geo.earW + geo.bodyW / 2}
            y={geo.panelH / 2 + 3}
            textAnchor="middle"
            style={{
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '8.5px',
              fontWeight: 600,
              fill: 'var(--foreground)',
            }}
          >
            {name} · 110-IDC REAR PUNCHDOWN & STRAIN BAR ({patchedCount}/{slots} DROPS)
          </text>
        </g>
      );
    }

    return (
      <g
        transform={`translate(${rackSlot.x}, ${rackSlot.y})`}
        data-patch-panel=""
        onMouseLeave={() => setHoveredSlot(null)}
        style={getHardwareCssVars(surfaceColor)}
      >
        {surfaceColor && (
          <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        )}
        {panelSvgInterior}
      </g>
    );
  }

  return (
    <div
      {...divProps}
      style={getHardwareCssVars(surfaceColor, style)}
      onMouseLeave={() => setHoveredSlot(null)}
      className={cn(
        'flex w-full flex-col gap-2 font-sans select-none',
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${geo.totalW} ${geo.panelH}`}
        data-u-height={geo.u}
        data-form-factor={geo.is10Inch ? 'rack-10in' : 'rack-19in'}
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label={`${name} ${slots}-port keystone patch panel`}
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        {panelSvgInterior}
      </svg>

      {/* Progressive-Disclosure 1-Line Patch Circuit Readout */}
      {telemetry && focusedCell && !focusedCell.blank && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 text-xs text-card-foreground">
          <div className="flex items-center gap-2 min-w-0">
            {pinnedSlot === focusedCell.slot && (
              <PushPinSimpleIcon
                weight="fill"
                className="size-3 shrink-0 text-foreground"
              />
            )}
            <span className="font-mono font-semibold tabular-nums text-foreground">
              Slot {focusedCell.padSlot}
            </span>
            <span className="rounded-lg bg-muted px-1.5 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">
              {[
                focusedCell.assignment.speed,
                focusedCell.portSpec.mediaLabel,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>

            {focusedCell.assignment.peer ? (
              <span className="inline-flex items-center gap-1.5 truncate text-foreground">
                <ArrowRightIcon className="size-3 shrink-0 text-muted-foreground" />
                <span className="font-medium truncate">
                  {focusedCell.assignment.peer}
                </span>
                {focusedCell.assignment.peerPort && (
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    :{focusedCell.assignment.peerPort}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground">
                {focusedCell.assignment.connected
                  ? 'Patched'
                  : 'Keystone loaded · unpatched'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
            {focusedCell.assignment.poe && (
              <span className="inline-flex items-center gap-1 text-[#b45309] dark:text-[#f2af54]">
                <LightningIcon weight="fill" className="size-3" />
                {formatPoe(focusedCell.assignment.poe)}
              </span>
            )}
            {focusedCell.assignment.vlan !== undefined && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-1.5 py-0.5 text-foreground">
                <span
                  className="size-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      focusedCell.assignment.color ?? '#58a9e9',
                  }}
                />
                VLAN {focusedCell.assignment.vlan}
              </span>
            )}
            <span className="text-muted-foreground">
              {patchedCount}/{slots} active
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
