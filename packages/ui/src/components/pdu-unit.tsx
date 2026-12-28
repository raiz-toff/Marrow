'use client';

import React, { useContext, useMemo, useState } from 'react';
import {
  ArrowRightIcon,
  LightningIcon,
  PushPinSimpleIcon,
} from '@phosphor-icons/react';
import { cn } from '../lib/utils.js';
import {
  RackCabinetSlotContext,
  type HardwareFace,
  type HardwareFormFactor,
} from './hardware-defs.js';
import { PortBank } from './port-cassette.js';
import {
  ChassisFrame,
  LcmScreenBay,
  StatusLedCluster,
  VentGrilleBay,
} from './chassis-frame.js';
import { PowerPort } from './power-port.js';
import { Rj45Port } from './rj45-port.js';
import { ConsolePort } from './console-port.js';

export type PduPreset =
  | '1u-switched-12x-c13'
  | '1u-high-density-16x-c13'
  | '10in-switched-6x-c13';

export interface PduOutletAssignment {
  /** 1-based IEC C13 outlet index (`1..outlets`). */
  outlet: number;
  /** Powered downstream device & PSU (`"truenas-01:psu1"`, `"core-sw:psu1"`). */
  peer?: string;
  /** Switched relay assignment (`"on"`, `"off"`, `"reserved"`). @default "on" */
  state?: 'on' | 'off' | 'reserved' | 'overload';
}

export interface PduUnitProps extends React.ComponentProps<'div'> {
  /** Switched 1U rack PDU preset. @default "1u-switched-12x-c13" */
  preset?: PduPreset;
  /** Redundant electrical feed identifier (`"FEED A"`, `"FEED B"`). @default "FEED A" */
  feed?: string;
  /** Static input voltage / circuit rating (`"208V · 20A"`, `"120V · 15A"`). @default "208V · 20A" */
  circuitLabel?: string;
  /** Active viewing face (PDUs commonly mount on rear rails). @default "front" */
  face?: HardwareFace;
  /** Vendor stamp. @default "MARROW" */
  vendor?: string;
  /** Model stamp override. */
  model?: string;
  /** Sparse per-outlet power cord assignments. */
  outlets?: readonly PduOutletAssignment[];
  /** Mark unassigned outlets active (`true`) or unpatched (`false`). @default true */
  defaultEnergized?: boolean;
  /** Render `#10-32` rack ear screws. @default true */
  mounted?: boolean;
  /** Show 1-line static outlet assignment strip beneath chassis. @default true */
  telemetry?: boolean;
  /** Optional custom anodized chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
  /** Fired when an IEC outlet is clicked/pinned. */
  onSelectOutlet?: (outlet: PduOutletAssignment) => void;
}

interface PduPresetConfig {
  formFactor: HardwareFormFactor;
  model: string;
  outletCount: number;
  banks: number;
  defaultCircuit: string;
}

const PDU_PRESETS: Record<PduPreset, PduPresetConfig> = {
  '1u-switched-12x-c13': {
    formFactor: 'rack-19in',
    model: 'PDU-12C13-SW',
    outletCount: 12,
    banks: 2,
    defaultCircuit: '208V · 20A',
  },
  '1u-high-density-16x-c13': {
    formFactor: 'rack-19in',
    model: 'PDU-16C13-HD',
    outletCount: 16,
    banks: 2,
    defaultCircuit: '208V · 30A',
  },
  '10in-switched-6x-c13': {
    formFactor: 'rack-10in',
    model: 'PDU-10IN-6C13',
    outletCount: 6,
    banks: 1,
    defaultCircuit: '120V · 15A',
  },
};

/**
 * Switched `1U` Rack `<PduUnit />` (`19"` 12/16-outlet and `10"` 6-outlet IEC 60320 C13)
 * with Feed A/B circuit designation, OOB NMC port, and per-outlet downstream PSU mapping.
 */
export function PduUnit({
  preset = '1u-switched-12x-c13',
  feed = 'FEED A',
  circuitLabel,
  face = 'front',
  vendor = 'MARROW',
  model,
  outlets = [],
  defaultEnergized = true,
  mounted = true,
  telemetry = true,
  idPrefix,
  onSelectOutlet,
  className,
  ...divProps
}: PduUnitProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const effFace =
    rackSlot && rackSlot.mountFace === 'both' ? rackSlot.activeFace : face;
  const cfg = PDU_PRESETS[preset];
  const modelName = model ?? cfg.model;
  const circuitText = circuitLabel ?? cfg.defaultCircuit;

  const lookup = useMemo(() => {
    const map = new Map<number, PduOutletAssignment>();
    for (const o of outlets) map.set(o.outlet, o);
    return map;
  }, [outlets]);

  const resolvedOutlets = useMemo<PduOutletAssignment[]>(
    () =>
      Array.from({ length: cfg.outletCount }, (_, idx) => {
        const num = idx + 1;
        const custom = lookup.get(num);
        if (custom) return { state: 'on', ...custom };
        return {
          outlet: num,
          state: defaultEnergized ? 'on' : 'off',
        };
      }),
    [cfg.outletCount, lookup, defaultEnergized],
  );

  const [hoveredNum, setHoveredNum] = useState<number | null>(null);
  const [pinnedNum, setPinnedNum] = useState<number | null>(null);
  const activeNum = hoveredNum ?? pinnedNum ?? 1;
  const focused =
    resolvedOutlets.find((o) => o.outlet === activeNum) ?? resolvedOutlets[0];

  const perBank = cfg.outletCount / cfg.banks;

  const telemetryBar =
    telemetry && !rackSlot && focused ? (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 text-xs text-card-foreground">
        <div className="flex items-center gap-2 min-w-0">
          {pinnedNum === focused.outlet && (
            <PushPinSimpleIcon
              weight="fill"
              className="size-3 shrink-0 text-foreground"
            />
          )}
          <LightningIcon
            weight="fill"
            className="size-3.5 shrink-0 text-[#b45309] dark:text-[#f2af54]"
          />
          <span className="font-mono font-semibold tabular-nums text-foreground">
            Outlet C13-{String(focused.outlet).padStart(2, '0')}
          </span>
          {focused.peer ? (
            <span className="inline-flex items-center gap-1.5 truncate text-foreground">
              <ArrowRightIcon className="size-3 shrink-0 text-muted-foreground" />
              <span className="font-mono truncate">{focused.peer}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">
              {focused.state === 'off' ? 'Unassigned' : 'IEC 60320 C13'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
          <span className="text-foreground">{feed}</span>
          <span>·</span>
          <span>{circuitText}</span>
        </div>
      </div>
    ) : null;

  return (
    <ChassisFrame
      {...divProps}
      onMouseLeave={() => setHoveredNum(null)}
      formFactor={cfg.formFactor}
      u={1}
      face={effFace}
      mounted={mounted}
      modelLabel={modelName}
      gap={10}
      paddingX={12}
      telemetryBar={telemetryBar}
      idPrefix={idPrefix}
      className={cn(className)}
    >
      {effFace === 'front' ? (
        <>
          <StatusLedCluster
            vendorLabel={vendor}
            modelLabel={modelName}
            width={cfg.formFactor === 'rack-10in' ? 60 : 68}
            leds={[
              { label: 'IN', state: 'ok' },
              { label: 'BRK', state: 'ok' },
            ]}
          />
          <LcmScreenBay
            width={cfg.formFactor === 'rack-10in' ? 78 : 88}
            mode="poe"
            primaryMetric={feed}
            secondaryMetric={circuitText}
          />
          {cfg.formFactor !== 'rack-10in' && (
            <PortBank rows={1} density="1u-compact">
              <Rj45Port label="NMC" color="#19A9B8" />
              <ConsolePort label="ENV" connected={false} />
            </PortBank>
          )}
          {Array.from({ length: cfg.banks }).map((_, bIdx) => {
            const slice = resolvedOutlets.slice(
              bIdx * perBank,
              (bIdx + 1) * perBank,
            );
            return (
              <PortBank
                key={bIdx}
                rows={1}
                density="1u-compact"
                align="right"
              >
                {slice.map((out) => {
                  const st = out.state ?? 'on';
                  const connected = st !== 'off';
                  const color =
                    st === 'overload'
                      ? '#fc7145'
                      : Boolean(out.peer)
                        ? '#f2af54'
                        : '#4cbc64';
                  return (
                    <PowerPort
                      key={out.outlet}
                      label={String(out.outlet).padStart(2, '0')}
                      status={
                        st === 'overload'
                          ? 'down'
                          : st === 'on'
                            ? 'up'
                            : 'planned'
                      }
                      color={connected ? color : undefined}
                      peer={out.peer}
                      connected={connected}
                      onMouseEnter={() => setHoveredNum(out.outlet)}
                      onFocus={() => setHoveredNum(out.outlet)}
                      onClick={() => {
                        setPinnedNum((prev) =>
                          prev === out.outlet ? null : out.outlet,
                        );
                        onSelectOutlet?.(out);
                      }}
                    />
                  );
                })}
              </PortBank>
            );
          })}
        </>
      ) : (
        <>
          <VentGrilleBay
            width={cfg.formFactor === 'rack-10in' ? 230 : 520}
            fans={0}
          />
          <PortBank rows={1} density="1u-compact" align="right">
            <PowerPort label="IN-20A" color="#f2af54" />
          </PortBank>
        </>
      )}
    </ChassisFrame>
  );
}
