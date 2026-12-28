'use client';

import React, { useContext, useId, useMemo, useRef, useState } from 'react';
import { cn } from '../lib/utils.js';
import {
  HW_STROKE,
  HardwareCadDefs,
  getHardwareCssVars,
  sanitizeSvgId,
} from './hardware-defs.js';
import { ChassisMountSlotContext } from './port-cassette.js';
import type {
  BaseBayPositionProps,
  BayMeasureContext,
  HardwareBaySpec,
} from './chassis-frame.js';

export type DriveFormFactor = 'hdd-3.5' | 'ssd-2.5' | 'nvme-e1s';
export type DriveHealthState = 'online' | 'active' | 'spare' | 'rebuild' | 'fault' | 'empty';

export interface DriveSledAssignment {
  /** 1-based bay slot index (`1..bays`). */
  bay: number;
  /** Storage capacity silkscreen tag (`"16TB"`, `"3.84TB"`, `"960GB"`). */
  capacity?: string;
  /** Drive protocol / pool label (`"NVMe"`, `"SAS"`, `"ZFS-01"`). */
  pool?: string;
  /** Architectural sled assignment state (`"online"`, `"active"`, `"spare"`, `"fault"`, `"empty"`). @default "online" */
  state?: DriveHealthState;
}

export interface DriveBayProps
  extends Omit<React.ComponentProps<'div'>, 'onSelect'>,
    BaseBayPositionProps {
  /** Physical hot-swap carrier standard (`"hdd-3.5"` LFF, `"ssd-2.5"` SFF, `"nvme-e1s"` EDSFF ruler). @default "ssd-2.5" */
  media?: DriveFormFactor;
  /** Total carrier slots in the bay matrix. @default 8 */
  bays?: number;
  /** Matrix rows (`1..4`; ignored for vertical `nvme-e1s` / vertical `ssd-2.5` columns). */
  rows?: 1 | 2 | 3 | 4;
  /** Sparse per-bay status & capacity assignments. Unassigned bays default to `"online"` unless `unloaded` is true. */
  drives?: readonly DriveSledAssignment[];
  /** Default capacity tag for populated bays (`"3.84TB"`, `"16TB"`). */
  defaultCapacity?: string;
  /** Render unassigned slots as blank filler sleds (`true`) or online drives (`false`). @default false */
  unloaded?: boolean;
  /** Show 1-line live drive telemetry footer when rendered standalone. @default true */
  telemetry?: boolean;
  /** Optional custom anodized carrier finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Optional deterministic SVG `<defs>` ID prefix. */
  idPrefix?: string;
  /** Fired when a drive sled is clicked or pinned via keyboard. */
  onSelectBay?: (drive: DriveSledAssignment) => void;
}

function getDriveCellDimensions(media: DriveFormFactor, rows: number) {
  if (media === 'hdd-3.5') {
    // Horizontal 3.5" LFF carrier sleds (fits 4 across in 1U or 12 in 2U/3×4)
    return {
      orientation: 'horizontal' as const,
      cellW: 212,
      cellH: rows >= 3 ? 52 : rows === 2 ? 74 : 68,
      gapX: 6,
      gapY: 5,
    };
  }
  if (media === 'nvme-e1s') {
    // Vertical EDSFF E1.S ruler flash sleds (high-density 1U all-flash array)
    return {
      orientation: 'vertical' as const,
      cellW: 28,
      cellH: 74,
      gapX: 3.5,
      gapY: 4,
    };
  }
  // 'ssd-2.5': Horizontal when multi-row, vertical 2.5" SFF blades when single-row >= 8 bays
  if (rows === 1) {
    return {
      orientation: 'vertical' as const,
      cellW: 38,
      cellH: 74,
      gapX: 4,
      gapY: 4,
    };
  }
  return {
    orientation: 'horizontal' as const,
    cellW: 112,
    cellH: rows >= 3 ? 44 : 36,
    gapX: 5,
    gapY: 4,
  };
}

export function measureDriveBay(
  props: DriveBayProps,
  _ctx?: BayMeasureContext,
): { width: number; height: number } {
  const media = props.media ?? 'ssd-2.5';
  const bays = Math.max(1, props.bays ?? 8);
  const rows = media === 'nvme-e1s' ? 1 : (props.rows ?? (media === 'hdd-3.5' && bays > 4 ? 2 : 1));
  const cols = Math.ceil(bays / rows);
  const dim = getDriveCellDimensions(media, rows);
  const innerW = cols * dim.cellW + Math.max(0, cols - 1) * dim.gapX;
  const innerH = rows * dim.cellH + Math.max(0, rows - 1) * dim.gapY;
  return { width: innerW + 10, height: innerH + 10 };
}

function DriveSledSvg({
  uid,
  x,
  y,
  w,
  h,
  orientation,
  assignment,
  selected,
  pinned,
  tabIndex,
  nodeRef,
  onHover,
  onSelect,
  onNavigate,
}: {
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'horizontal' | 'vertical';
  assignment: DriveSledAssignment;
  selected: boolean;
  pinned: boolean;
  tabIndex: number;
  nodeRef: (el: SVGGElement | null) => void;
  onHover: () => void;
  onSelect: () => void;
  onNavigate: (dir: 'left' | 'right' | 'up' | 'down') => void;
}) {
  const state = assignment.state ?? 'online';
  const isEmpty = state === 'empty';
  const padBay = String(assignment.bay).padStart(2, '0');

  const actLed =
    state === 'online'
      ? '#4cbc64'
      : state === 'active'
        ? '#19A9B8'
        : state === 'spare' || state === 'rebuild'
          ? '#f2af54'
          : undefined;
  const fltLed =
    state === 'fault'
      ? '#fc7145'
      : state === 'spare' || state === 'rebuild'
        ? '#f2af54'
        : undefined;

  return (
    <g
      ref={nodeRef}
      transform={`translate(${x}, ${y})`}
      role="button"
      tabIndex={tabIndex}
      data-drive-sled=""
      data-drive-state={state}
      aria-pressed={selected || pinned}
      aria-label={`Drive bay ${padBay}${isEmpty ? ' empty' : ` (${assignment.capacity ?? 'populated'}, ${state})`}`}
      onMouseEnter={onHover}
      onFocus={onHover}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          onNavigate('left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          onNavigate('right');
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          onNavigate('up');
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          onNavigate('down');
        }
      }}
      className="group cursor-pointer outline-none focus-visible:outline-none"
    >
      {/* Die-cast carrier bezel */}
      <rect
        x="0"
        y="0"
        width={w}
        height={h}
        rx="2.5"
        fill={isEmpty ? `url(#${uid}-chassis)` : `url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1"
        style={{ opacity: isEmpty ? 0.55 : 1 }}
      />

      {!isEmpty &&
        (orientation === 'horizontal' ? (
          <g>
            {/* Left spring-release cam latch button */}
            <rect
              x="4"
              y="4.5"
              width="12"
              height={h - 9}
              rx="1.8"
              fill="#17171d"
              stroke="#09090b"
              strokeWidth="0.85"
            />
            <rect
              x="6.2"
              y={h / 2 - 6}
              width="7.6"
              height="12"
              rx="1.2"
              fill={state === 'fault' ? '#fc7145' : '#19A9B8'}
            />

            {/* Perforated airflow mesh across carrier handle */}
            <rect
              x="20"
              y="5"
              width={Math.max(24, w - 58)}
              height={h - 10}
              rx="1.8"
              fill={`url(#${uid}-vent)`}
            />

            {/* Capacity + Bay index stamp pill */}
            <rect
              x="24"
              y={h / 2 - 7}
              width={Math.min(68, Math.max(38, w - 68))}
              height="14"
              rx="2"
              fill="#0d0d11"
              fillOpacity="0.88"
            />
            <text
              x="28"
              y={h / 2 + 2.8}
              style={{
                fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                fontSize: '7.8px',
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                fill: '#f4f4f5',
              }}
            >
              {padBay}
              {assignment.capacity ? ` · ${assignment.capacity}` : ''}
            </text>

            {/* Right ACT / FLT dual optical light-pipes */}
            <circle
              cx={w - 11}
              cy={h / 2 - 4.5}
              r="2.3"
              fill={actLed ?? '#1c1c22'}
              stroke="#09090b"
              strokeWidth="0.65"
            />
            <circle
              cx={w - 11}
              cy={h / 2 + 4.5}
              r="2.3"
              fill={fltLed ?? '#1c1c22'}
              stroke="#09090b"
              strokeWidth="0.65"
            />
          </g>
        ) : (
          <g>
            {/* Vertical SFF / EDSFF E1.S top index + dual LEDs */}
            <text
              x={w / 2}
              y="10"
              textAnchor="middle"
              style={{
                fontFamily: 'var(--font-mono, ui-monospace, monospace)',
                fontSize: '7.2px',
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                fill: 'var(--foreground)',
              }}
            >
              {padBay}
            </text>
            <circle
              cx={w / 2 - 4}
              cy="15.5"
              r="1.9"
              fill={actLed ?? '#1c1c22'}
              stroke="#09090b"
              strokeWidth="0.6"
            />
            <circle
              cx={w / 2 + 4}
              cy="15.5"
              r="1.9"
              fill={fltLed ?? '#1c1c22'}
              stroke="#09090b"
              strokeWidth="0.6"
            />

            {/* Center perforated airflow grille */}
            <rect
              x="3.5"
              y="21"
              width={Math.max(8, w - 7)}
              height={Math.max(16, h - 38)}
              rx="1.5"
              fill={`url(#${uid}-vent)`}
            />

            {/* Bottom ejector latch release tab */}
            <rect
              x="4.5"
              y={h - 13}
              width={Math.max(8, w - 9)}
              height="9"
              rx="1.5"
              fill="#17171d"
              stroke="#09090b"
              strokeWidth="0.8"
            />
            <rect
              x={w / 2 - 5}
              y={h - 10}
              width="10"
              height="3.2"
              rx="1"
              fill={state === 'fault' ? '#fc7145' : '#19A9B8'}
            />
          </g>
        ))}

      {/* Selection / keyboard focus-visible ring */}
      <rect
        x="0.8"
        y="0.8"
        width={w - 1.6}
        height={h - 1.6}
        rx="2.2"
        fill="none"
        stroke="#19A9B8"
        strokeWidth={pinned ? 1.7 : 1.3}
        className={cn(
          selected || pinned
            ? 'opacity-100'
            : 'opacity-0 group-focus-visible:opacity-100',
        )}
      />
    </g>
  );
}

function DriveBayBase({
  media = 'ssd-2.5',
  bays = 8,
  rows: rowsProp,
  drives = [],
  defaultCapacity,
  unloaded = false,
  telemetry = true,
  x: _x,
  align: _align,
  surfaceColor,
  idPrefix,
  onSelectBay,
  className,
  style,
  ...divProps
}: DriveBayProps) {
  const chassisSlot = useContext(ChassisMountSlotContext);
  const rawId = useId();
  const uid = chassisSlot?.uid ?? sanitizeSvgId(rawId, idPrefix);

  const totalBays = Math.max(1, bays);
  const rows =
    media === 'nvme-e1s'
      ? 1
      : (rowsProp ?? (media === 'hdd-3.5' && totalBays > 4 ? 2 : 1));
  const cols = Math.ceil(totalBays / rows);
  const dim = getDriveCellDimensions(media, rows);

  const fallbackCap =
    defaultCapacity ??
    (media === 'hdd-3.5' ? '16TB' : media === 'nvme-e1s' ? '7.68T' : '3.84T');

  const resolvedDrives = useMemo<DriveSledAssignment[]>(() => {
    const map = new Map<number, DriveSledAssignment>();
    for (const d of drives) map.set(d.bay, d);
    return Array.from({ length: totalBays }, (_, idx) => {
      const bay = idx + 1;
      const custom = map.get(bay);
      if (custom) {
        return {
          ...custom,
          capacity:
            custom.state === 'empty'
              ? undefined
              : (custom.capacity ?? fallbackCap),
          state: custom.state ?? 'online',
        };
      }
      return unloaded
        ? { bay, state: 'empty' }
        : { bay, capacity: fallbackCap, state: 'online' };
    });
  }, [totalBays, drives, unloaded, fallbackCap]);

  const [hoveredBay, setHoveredBay] = useState<number | null>(null);
  const [pinnedBay, setPinnedBay] = useState<number | null>(null);
  const [rovingBay, setRovingBay] = useState<number>(1);
  const sledRefs = useRef<Map<number, SVGGElement>>(new Map());

  const activeBay = hoveredBay ?? pinnedBay ?? rovingBay;
  const focusedDrive =
    resolvedDrives.find((d) => d.bay === activeBay) ?? resolvedDrives[0];

  const innerW = cols * dim.cellW + Math.max(0, cols - 1) * dim.gapX;
  const innerH = rows * dim.cellH + Math.max(0, rows - 1) * dim.gapY;
  const cageW = innerW + 8;
  const cageH = innerH + 8;

  const navigateFromBay = (
    bay: number,
    dir: 'left' | 'right' | 'up' | 'down',
  ) => {
    const zeroIdx = bay - 1;
    const r = Math.floor(zeroIdx / cols);
    const c = zeroIdx % cols;
    const nr =
      dir === 'up'
        ? Math.max(0, r - 1)
        : dir === 'down'
          ? Math.min(rows - 1, r + 1)
          : r;
    const nc =
      dir === 'left'
        ? Math.max(0, c - 1)
        : dir === 'right'
          ? Math.min(cols - 1, c + 1)
          : c;
    const nextBay = Math.min(totalBays, nr * cols + nc + 1);
    setRovingBay(nextBay);
    setHoveredBay(nextBay);
    sledRefs.current.get(nextBay)?.focus();
  };

  const renderCageInterior = (offsetX: number, offsetY: number) => (
    <g transform={`translate(${offsetX}, ${offsetY})`} data-drive-bay="">
      <rect
        x="0"
        y="0"
        width={cageW}
        height={cageH}
        rx="3.5"
        fill="#09090b"
        stroke={HW_STROKE}
        strokeWidth="1.15"
      />
      {resolvedDrives.map((drv, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const sx = 4 + c * (dim.cellW + dim.gapX);
        const sy = 4 + r * (dim.cellH + dim.gapY);
        return (
          <DriveSledSvg
            key={drv.bay}
            uid={uid}
            x={sx}
            y={sy}
            w={dim.cellW}
            h={dim.cellH}
            orientation={dim.orientation}
            assignment={drv}
            selected={hoveredBay === drv.bay}
            pinned={pinnedBay === drv.bay}
            tabIndex={rovingBay === drv.bay ? 0 : -1}
            nodeRef={(el) => {
              if (el) sledRefs.current.set(drv.bay, el);
              else sledRefs.current.delete(drv.bay);
            }}
            onHover={() => {
              setHoveredBay(drv.bay);
              setRovingBay(drv.bay);
            }}
            onSelect={() => {
              setPinnedBay((prev) => (prev === drv.bay ? null : drv.bay));
              setRovingBay(drv.bay);
              onSelectBay?.(drv);
            }}
            onNavigate={(dir) => navigateFromBay(drv.bay, dir)}
          />
        );
      })}
    </g>
  );

  // Dual-mode 1: Inside <ChassisFrame />, mount directly as a pure SVG <g> bay
  if (chassisSlot) {
    const centeredY =
      chassisSlot.y + Math.max(0, (chassisSlot.bezelHeight - cageH) / 2);
    return renderCageInterior(chassisSlot.x, centeredY);
  }

  // Dual-mode 2: Standalone sheet-metal sub-enclosure SVG
  const outerW = cageW + 20;
  const outerH = cageH + 16;

  return (
    <div
      {...divProps}
      style={getHardwareCssVars(surfaceColor, style)}
      onMouseLeave={() => setHoveredBay(null)}
      className={cn(
        'flex w-full flex-col gap-2 font-sans select-none',
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${outerW} ${outerH}`}
        className="block w-full h-auto overflow-visible"
        role="group"
        aria-label={`${totalBays}-bay ${media} storage cage`}
      >
        <HardwareCadDefs uid={uid} surfaceColor={surfaceColor} />
        <rect
          x="1"
          y="1"
          width={outerW - 2}
          height={outerH - 2}
          rx="5"
          fill={`url(#${uid}-chassis)`}
          stroke={HW_STROKE}
          strokeWidth="1.3"
        />
        {renderCageInterior(10, 8)}
      </svg>

      {telemetry && focusedDrive && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 text-xs text-card-foreground">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="font-semibold text-foreground">
              Bay {String(focusedDrive.bay).padStart(2, '0')}
            </span>
            <span className="rounded-lg bg-muted px-1.5 py-0.5 text-muted-foreground">
              {media.toUpperCase()}
              {focusedDrive.capacity ? ` · ${focusedDrive.capacity}` : ''}
            </span>
            {focusedDrive.pool && (
              <span className="text-foreground">{focusedDrive.pool}</span>
            )}
          </div>
          <div className="flex items-center gap-2 font-mono tabular-nums text-muted-foreground">
            <span className="rounded-lg bg-muted px-1.5 py-0.5 text-foreground">
              {focusedDrive.state === 'rebuild'
                ? 'SPARE'
                : (focusedDrive.state ?? 'online').toUpperCase()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export const DriveBay = Object.assign(DriveBayBase, {
  baySpec: {
    kind: 'drive-bay',
    measure: measureDriveBay,
  } satisfies HardwareBaySpec<DriveBayProps>,
});
