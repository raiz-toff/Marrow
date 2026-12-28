'use client';

import React, { useContext } from 'react';
import { HardDrivesIcon } from '@phosphor-icons/react';
import { cn } from '../lib/utils.js';
import {
  RackCabinetSlotContext,
  type HardwareFace,
  type HardwareFormFactor,
  type RackUnitHeight,
} from './hardware-defs.js';
import { PortBank } from './port-cassette.js';
import {
  ChassisFrame,
  LcmScreenBay,
  PsuModuleBay,
  StatusLedCluster,
  VentGrilleBay,
} from './chassis-frame.js';
import {
  DriveBay,
  type DriveFormFactor,
  type DriveSledAssignment,
} from './drive-bay.js';
import { Rj45Port } from './rj45-port.js';
import { SfpPort } from './sfp-port.js';
import { QsfpPort } from './qsfp-port.js';

export type NasPreset =
  | 'rack-2u-12lff'
  | 'rack-1u-4lff'
  | 'all-flash-1u-16e1s'
  | '10in-6sff-nas';

export interface NasUnitProps extends React.ComponentProps<'div'> {
  /** Network storage chassis preset. @default "rack-2u-12lff" */
  preset?: NasPreset;
  /** Storage appliance hostname (`"truenas-01"`, `"ceph-nvme-01"`). @default "truenas-01" */
  hostname?: string;
  /** ZFS / RAID pool summary (`"ZFS · RAIDZ2 · 144TB"`, `"NVMe-oF · 122TB"`). */
  poolSummary?: string;
  /** Usable capacity metric shown on front OLED screen (`"144TB"`). */
  capacityLabel?: string;
  /** Front hot-swap bay face or rear NIC/BMC/PSU face. @default "front" */
  face?: HardwareFace;
  /** Vendor stamp. @default "MARROW" */
  vendor?: string;
  /** Model stamp override. */
  model?: string;
  /** Sparse per-bay drive capacity, pool, temperature & health states. */
  drives?: readonly DriveSledAssignment[];
  /** Render `#10-32` rack ear screws. @default true */
  mounted?: boolean;
  /** Show 1-line storage pool telemetry strip beneath chassis. @default true */
  telemetry?: boolean;
  /** Optional custom anodized chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

interface NasPresetConfig {
  formFactor: HardwareFormFactor;
  u: RackUnitHeight;
  model: string;
  media: DriveFormFactor;
  bays: number;
  rows?: 1 | 2 | 3 | 4;
  defaultCap: string;
  defaultPool: string;
  totalLabel: string;
}

const NAS_PRESETS: Record<NasPreset, NasPresetConfig> = {
  'rack-2u-12lff': {
    formFactor: 'rack-19in',
    u: 2,
    model: 'NAS-12LFF-ZFS',
    media: 'hdd-3.5',
    bays: 12,
    rows: 3,
    defaultCap: '16TB',
    defaultPool: 'ZFS · RAIDZ2 · 144TB',
    totalLabel: '144TB',
  },
  'rack-1u-4lff': {
    formFactor: 'rack-19in',
    u: 1,
    model: 'NVR-4LFF-1U',
    media: 'hdd-3.5',
    bays: 4,
    rows: 1,
    defaultCap: '16TB',
    defaultPool: 'RAID10 · 32TB NVR',
    totalLabel: '32TB',
  },
  'all-flash-1u-16e1s': {
    formFactor: 'rack-19in',
    u: 1,
    model: 'FLASH-16E1S',
    media: 'nvme-e1s',
    bays: 16,
    defaultCap: '7.68T',
    defaultPool: 'NVMe-oF · 100G RDMA',
    totalLabel: '122TB',
  },
  '10in-6sff-nas': {
    formFactor: 'rack-10in',
    u: 1,
    model: 'MINI-NAS-6SFF',
    media: 'ssd-2.5',
    bays: 6,
    rows: 1,
    defaultCap: '4TB',
    defaultPool: 'ZFS · RAIDZ1 · 20TB',
    totalLabel: '20TB',
  },
};

/**
 * ZFS / NVMe-oF / NVR `<NasUnit />` (`1U` 4-bay LFF, `2U` 12-bay LFF, `1U` 16-bay E1.S all-flash,
 * and `10"` 6-bay SFF mini-rack NAS) composed from `<ChassisFrame />` + `<DriveBay />`.
 */
export function NasUnit({
  preset = 'rack-2u-12lff',
  hostname = 'truenas-01',
  poolSummary,
  capacityLabel,
  face = 'front',
  vendor = 'MARROW',
  model,
  drives,
  mounted = true,
  telemetry = true,
  idPrefix,
  className,
  ...divProps
}: NasUnitProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const effFace = rackSlot ? rackSlot.activeFace : face;
  const cfg = NAS_PRESETS[preset];
  const modelName = model ?? cfg.model;
  const poolText = poolSummary ?? cfg.defaultPool;
  const capText = capacityLabel ?? cfg.totalLabel;

  const hasFault = drives?.some((d) => d.state === 'fault');
  const hasRebuild = drives?.some((d) => d.state === 'rebuild');

  const telemetryBar =
    telemetry && !rackSlot ? (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 text-xs text-card-foreground">
        <div className="flex items-center gap-2 min-w-0">
          <HardDrivesIcon className="size-3.5 shrink-0 text-[#0B7480] dark:text-[#19A9B8]" />
          <span className="font-mono font-semibold text-foreground">
            {hostname}
          </span>
          <span className="truncate font-mono text-xs tabular-nums text-muted-foreground">
            {poolText}
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
          <span className="rounded-lg bg-muted px-1.5 py-0.5 text-foreground">
            {hasFault ? 'DEGRADED' : hasRebuild ? 'HOT SPARE' : 'ONLINE'}
          </span>
          <span>
            {cfg.bays}× {cfg.media.toUpperCase()}
          </span>
        </div>
      </div>
    ) : null;

  return (
    <ChassisFrame
      {...divProps}
      formFactor={cfg.formFactor}
      u={cfg.u}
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
            width={cfg.formFactor === 'rack-10in' ? 62 : 74}
            leds={[
              { label: 'PWR', state: 'ok' },
              {
                label: 'ZFS',
                state: hasFault ? 'fault' : hasRebuild ? 'warn' : 'ok',
              },
              { label: 'NET', state: 'active' },
            ]}
          />
          {preset === 'all-flash-1u-16e1s' && (
            <LcmScreenBay
              width={86}
              mode="system"
              primaryMetric={capText}
              secondaryMetric="NVMe · ONLINE"
              status={hasFault ? 'down' : hasRebuild ? 'degraded' : 'up'}
            />
          )}
          <DriveBay
            media={cfg.media}
            bays={cfg.bays}
            rows={cfg.rows}
            defaultCapacity={cfg.defaultCap}
            drives={drives}
            telemetry={false}
          />
          {preset === 'all-flash-1u-16e1s' && (
            <PortBank rows={1} density="1u-compact" align="right">
              <QsfpPort label="Q1" color="#19A9B8" />
              <QsfpPort label="Q2" color="#19A9B8" />
            </PortBank>
          )}
          {preset === '10in-6sff-nas' && (
            <PortBank rows={1} density="1u-compact" align="right">
              <Rj45Port label="2.5G" color="#58a9e9" />
              <SfpPort label="10G" color="#19A9B8" />
            </PortBank>
          )}
        </>
      ) : cfg.formFactor === 'rack-10in' ? (
        <>
          <VentGrilleBay width={220} fans={2} />
          <PsuModuleBay
            index={1}
            width={176}
            watts="180W"
            inlet="c14"
            align="right"
          />
        </>
      ) : (
        <>
          <PortBank rows={1} density="1u-compact">
            <Rj45Port label="IPMI" color="#f2af54" />
            <Rj45Port label="1" color="#58a9e9" />
            <Rj45Port label="2" color="#58a9e9" />
            {preset === 'all-flash-1u-16e1s' ? (
              <>
                <QsfpPort label="Q1" color="#19A9B8" />
                <QsfpPort label="Q2" color="#19A9B8" />
              </>
            ) : (
              <>
                <SfpPort label="S1" color="#19A9B8" />
                <SfpPort label="S2" color="#19A9B8" />
              </>
            )}
          </PortBank>
          <VentGrilleBay width={280} fans={3} />
          <PsuModuleBay index={2} watts="800W" align="right" />
          <PsuModuleBay index={1} watts="800W" align="right" />
        </>
      )}
    </ChassisFrame>
  );
}
