'use client';

import React, { useContext } from 'react';
import { CpuIcon } from '@phosphor-icons/react';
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
  PcieBracketBay,
  PsuModuleBay,
  StatusLedCluster,
  VentGrilleBay,
} from './chassis-frame.js';
import { DriveBay, type DriveSledAssignment } from './drive-bay.js';
import { Rj45Port } from './rj45-port.js';
import { SfpPort } from './sfp-port.js';
import { QsfpPort } from './qsfp-port.js';
import { UsbCPort } from './usb-c-port.js';

export type ServerPreset =
  | 'compute-1u-10sff'
  | 'hypervisor-2u-12lff'
  | 'gpu-node-4u'
  | 'half-rack-minipc';

export interface ServerUnitProps extends React.ComponentProps<'div'> {
  /** Compute / hypervisor / GPU server preset. @default "compute-1u-10sff" */
  preset?: ServerPreset;
  /** Server hostname (`"pve-01"`, `"gpu-worker-01"`). @default "pve-01" */
  hostname?: string;
  /** Hardware CPU/GPU/RAM spec summary shown in telemetry strip (`"2× EPYC 9654 · 768GB"`). */
  spec?: string;
  /** Out-of-band BMC / iDRAC / IPMI IPv4 address (`"10.10.10.21"`). */
  bmcIp?: string;
  /** Front drive-bay/airflow face or rear PCIe/BMC/NIC/PSU face. @default "front" */
  face?: HardwareFace;
  /** Vendor silkscreen stamp. @default "MARROW" */
  vendor?: string;
  /** Model silkscreen override. */
  model?: string;
  /** Optional sparse per-bay drive status overrides. */
  drives?: readonly DriveSledAssignment[];
  /** Render `#10-32` rack ear screws. @default true */
  mounted?: boolean;
  /** Show 1-line compute node telemetry strip beneath chassis. @default true */
  telemetry?: boolean;
  /** Optional custom anodized chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

interface ServerPresetConfig {
  formFactor: HardwareFormFactor;
  span: 'full' | 'half';
  u: RackUnitHeight;
  model: string;
  defaultSpec: string;
}

const SERVER_PRESETS: Record<ServerPreset, ServerPresetConfig> = {
  'compute-1u-10sff': {
    formFactor: 'rack-19in',
    span: 'full',
    u: 1,
    model: 'SRV-1U-10NVME',
    defaultSpec: '2× Xeon 6740E · 512GB DDR5 · 10× NVMe',
  },
  'hypervisor-2u-12lff': {
    formFactor: 'rack-19in',
    span: 'full',
    u: 2,
    model: 'SRV-2U-12LFF',
    defaultSpec: 'EPYC 9354P · 384GB ECC · 12× 3.5" SAS',
  },
  'gpu-node-4u': {
    formFactor: 'rack-19in',
    span: 'full',
    u: 4,
    model: 'HGX-4U-8GPU',
    defaultSpec: '8× H200 SXM · 2TB DDR5 · 8× 400G RoCEv2',
  },
  'half-rack-minipc': {
    formFactor: 'rack-19in',
    span: 'half',
    u: 1,
    model: 'MS-01-10G',
    defaultSpec: 'i9-13900H · 96GB DDR5 · 2× 10G SFP+',
  },
};

/**
 * Compute, Hypervisor & GPU `<ServerUnit />` (`1U` SFF, `2U` LFF, `4U` 8-GPU node,
 * and `half-rack` mini-PC hypervisor) supporting full front & rear I/O elevations.
 */
export function ServerUnit({
  preset = 'compute-1u-10sff',
  hostname = 'pve-01',
  spec,
  bmcIp = '10.10.10.21',
  face = 'front',
  vendor = 'MARROW',
  model,
  drives,
  mounted = true,
  telemetry = true,
  idPrefix,
  className,
  ...divProps
}: ServerUnitProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const effFace = rackSlot ? rackSlot.activeFace : face;
  const cfg = SERVER_PRESETS[preset];
  const modelName = model ?? cfg.model;
  const specText = spec ?? cfg.defaultSpec;

  const telemetryBar =
    telemetry && !rackSlot ? (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 text-xs text-card-foreground">
        <div className="flex items-center gap-2 min-w-0">
          <CpuIcon className="size-3.5 shrink-0 text-[#0B7480] dark:text-[#19A9B8]" />
          <span className="font-mono font-semibold text-foreground">
            {hostname}
          </span>
          <span className="truncate text-muted-foreground">{specText}</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
          {bmcIp && (
            <span className="rounded-lg bg-muted px-1.5 py-0.5 text-foreground">
              BMC {bmcIp}
            </span>
          )}
          <span>{cfg.u}U</span>
        </div>
      </div>
    ) : null;

  return (
    <ChassisFrame
      {...divProps}
      formFactor={cfg.formFactor}
      span={cfg.span}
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
      {preset === 'half-rack-minipc' ? (
        effFace === 'front' ? (
          <>
            <StatusLedCluster
              vendorLabel={vendor}
              modelLabel={modelName}
              width={66}
              leds={[
                { label: 'PWR', state: 'ok' },
                { label: 'NVMe', state: 'active' },
              ]}
            />
            <VentGrilleBay width={132} fans={1} />
            <PortBank rows={1} density="1u-compact" align="right">
              <UsbCPort label="U4" color="#19A9B8" />
              <Rj45Port label="2.5G" color="#58a9e9" />
              <Rj45Port label="vPRO" color="#f2af54" />
              <SfpPort label="S1" color="#19A9B8" />
              <SfpPort label="S2" color="#19A9B8" />
            </PortBank>
          </>
        ) : (
          <>
            <VentGrilleBay width={240} fans={2} />
            <PsuModuleBay
              index={1}
              width={176}
              watts="180W"
              inlet="dc-terminal"
              align="right"
            />
          </>
        )
      ) : preset === 'compute-1u-10sff' ? (
        effFace === 'front' ? (
          <>
            <StatusLedCluster
              vendorLabel={vendor}
              modelLabel={modelName}
              width={72}
              leds={[
                { label: 'PWR', state: 'ok' },
                { label: 'UID', state: 'active' },
                { label: 'HLT', state: 'ok' },
              ]}
            />
            <DriveBay
              media="ssd-2.5"
              bays={10}
              defaultCapacity="3.84T"
              drives={drives}
              telemetry={false}
            />
            <PortBank rows={1} density="1u-compact" align="right">
              <UsbCPort label="KVM" connected={false} />
            </PortBank>
          </>
        ) : (
          <>
            <PcieBracketBay slots={2} profile="lp" />
            <PortBank rows={1} density="1u-compact">
              <Rj45Port label="BMC" color="#f2af54" />
              <Rj45Port label="1" color="#58a9e9" />
              <Rj45Port label="2" color="#58a9e9" />
              <SfpPort label="S1" color="#19A9B8" />
              <SfpPort label="S2" color="#19A9B8" />
            </PortBank>
            <VentGrilleBay width={190} fans={3} />
            <PsuModuleBay index={2} watts="800W" align="right" />
            <PsuModuleBay index={1} watts="800W" align="right" />
          </>
        )
      ) : preset === 'hypervisor-2u-12lff' ? (
        effFace === 'front' ? (
          <>
            <StatusLedCluster
              vendorLabel={vendor}
              modelLabel={modelName}
              width={74}
              leds={[
                { label: 'PWR', state: 'ok' },
                { label: 'BMC', state: 'active' },
                { label: 'HLT', state: 'ok' },
              ]}
            />
            <DriveBay
              media="hdd-3.5"
              bays={12}
              rows={3}
              defaultCapacity="16TB"
              drives={drives}
              telemetry={false}
            />
          </>
        ) : (
          <>
            <PcieBracketBay slots={3} profile="fh" />
            <PortBank rows={1} density="1u-compact">
              <Rj45Port label="BMC" color="#f2af54" />
              <Rj45Port label="1" color="#58a9e9" />
              <Rj45Port label="2" color="#58a9e9" />
              <SfpPort label="S1" color="#19A9B8" />
              <SfpPort label="S2" color="#19A9B8" />
            </PortBank>
            <VentGrilleBay width={220} fans={3} />
            <PsuModuleBay index={2} watts="1100W" align="right" />
            <PsuModuleBay index={1} watts="1100W" align="right" />
          </>
        )
      ) : // 'gpu-node-4u'
      effFace === 'front' ? (
        <>
          <StatusLedCluster
            vendorLabel={vendor}
            modelLabel={modelName}
            width={78}
            leds={[
              { label: 'PWR', state: 'ok' },
              { label: 'GPU', state: 'active' },
              { label: 'RDMA', state: 'active' },
              { label: 'THM', state: 'ok' },
            ]}
          />
          <LcmScreenBay
            width={96}
            mode="system"
            primaryMetric="8× H200"
            secondaryMetric="8× 400G RoCE"
          />
          <VentGrilleBay width={470} fans={4} />
          <DriveBay
            media="nvme-e1s"
            bays={8}
            defaultCapacity="7.68T"
            drives={drives}
            telemetry={false}
            align="right"
          />
        </>
      ) : (
        <>
          <PortBank rows={2} density="1u-compact">
            <Rj45Port label="BMC" color="#f2af54" />
            <Rj45Port label="MGT" color="#58a9e9" />
            <QsfpPort label="G1" color="#19A9B8" />
            <QsfpPort label="G2" color="#19A9B8" />
            <QsfpPort label="G3" color="#19A9B8" />
            <QsfpPort label="G4" color="#19A9B8" />
            <QsfpPort label="G5" color="#19A9B8" />
            <QsfpPort label="G6" color="#19A9B8" />
            <QsfpPort label="G7" color="#19A9B8" />
            <QsfpPort label="G8" color="#19A9B8" />
          </PortBank>
          <VentGrilleBay width={220} fans={3} />
          <PsuModuleBay index={2} watts="2400W" align="right" />
          <PsuModuleBay index={1} watts="2400W" align="right" />
        </>
      )}
    </ChassisFrame>
  );
}
