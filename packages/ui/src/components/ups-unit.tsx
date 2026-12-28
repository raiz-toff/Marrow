'use client';

import React, { useContext } from 'react';
import { LightningIcon } from '@phosphor-icons/react';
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
import { PowerPort } from './power-port.js';
import { Rj45Port } from './rj45-port.js';
import { SerialPort } from './serial-port.js';
import { UsbCPort } from './usb-c-port.js';

export type UpsPreset =
  | '2u-smart-1500va'
  | '1u-lithium-1000va'
  | '10in-1u-lifepo4';

export interface UpsUnitProps extends React.ComponentProps<'div'> {
  /** Rack UPS backup preset. @default "2u-smart-1500va" */
  preset?: UpsPreset;
  /** Static rated apparent/real capacity (`"1500VA / 1000W"`, `"1000VA / 800W"`). */
  capacity?: string;
  /** Upstream AC input circuit & plug (`"120V · NEMA 5-15P"`, `"208V · L6-20P"`). */
  inputCircuit?: string;
  /** Battery chemistry stamp (`"AGM · VRLA"`, `"Li-Ion"`, `"LiFePO4"`). */
  chemistry?: string;
  /** Front LCM/battery-cartridge face or rear IEC C13 backup outlet face. @default "front" */
  face?: HardwareFace;
  /** Vendor stamp. @default "MARROW" */
  vendor?: string;
  /** Model stamp override. */
  model?: string;
  /** Render `#10-32` rack ear screws. @default true */
  mounted?: boolean;
  /** Show 1-line static electrical rating strip beneath chassis. @default true */
  telemetry?: boolean;
  /** Optional custom anodized chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

interface UpsPresetConfig {
  formFactor: HardwareFormFactor;
  u: RackUnitHeight;
  model: string;
  outletCount: number;
  ventW: number;
  defaultVa: string;
  defaultCapacity: string;
  defaultCircuit: string;
  defaultChemistry: string;
}

const UPS_PRESETS: Record<UpsPreset, UpsPresetConfig> = {
  '2u-smart-1500va': {
    formFactor: 'rack-19in',
    u: 2,
    model: 'UPS-1500VA-2U',
    outletCount: 8,
    ventW: 680,
    defaultVa: '1500VA',
    defaultCapacity: '1500VA / 1000W',
    defaultCircuit: '120V · 15A',
    defaultChemistry: 'AGM · VRLA',
  },
  '1u-lithium-1000va': {
    formFactor: 'rack-19in',
    u: 1,
    model: 'UPS-1000L-1U',
    outletCount: 6,
    ventW: 680,
    defaultVa: '1000VA',
    defaultCapacity: '1000VA / 800W',
    defaultCircuit: '120V · 15A',
    defaultChemistry: 'Li-Ion',
  },
  '10in-1u-lifepo4': {
    formFactor: 'rack-10in',
    u: 1,
    model: 'UPS-10IN-LFP',
    outletCount: 4,
    ventW: 280,
    defaultVa: '750VA',
    defaultCapacity: '750VA / 600W',
    defaultCircuit: '120V · 15A',
    defaultChemistry: 'LiFePO4',
  },
};

/**
 * Line-Interactive & Lithium-Ion Rack `<UpsUnit />` (`2U` 1500VA Smart-UPS, `1U` 1000VA Lithium,
 * and `10"` `1U` LiFePO4 mini-rack UPS) with static rated VA/chemistry specs and rear IEC C13 outlets.
 */
export function UpsUnit({
  preset = '2u-smart-1500va',
  capacity,
  inputCircuit,
  chemistry,
  face = 'front',
  vendor = 'MARROW',
  model,
  mounted = true,
  telemetry = true,
  idPrefix,
  className,
  ...divProps
}: UpsUnitProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const effFace = rackSlot ? rackSlot.activeFace : face;
  const cfg = UPS_PRESETS[preset];
  const modelName = model ?? cfg.model;
  const capText = capacity ?? cfg.defaultCapacity;
  const circuitText = inputCircuit ?? cfg.defaultCircuit;
  const chemText = chemistry ?? cfg.defaultChemistry;

  const telemetryBar =
    telemetry && !rackSlot ? (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 text-xs text-card-foreground">
        <div className="flex items-center gap-2">
          <LightningIcon
            weight="fill"
            className="size-3.5 shrink-0 text-[#1f883d] dark:text-[#4cbc64]"
          />
          <span className="font-mono font-semibold text-foreground">
            {modelName}
          </span>
          <span className="rounded-lg bg-muted px-1.5 py-0.5 font-mono text-xs tabular-nums text-foreground">
            {chemText}
          </span>
        </div>
        <div className="flex items-center gap-2.5 font-mono text-xs tabular-nums text-muted-foreground">
          <span className="text-foreground">{capText}</span>
          <span>·</span>
          <span>
            {circuitText} · {cfg.outletCount}× C13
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
      gap={12}
      paddingX={14}
      telemetryBar={telemetryBar}
      idPrefix={idPrefix}
      className={cn(className)}
    >
      {effFace === 'front' ? (
        <>
          <StatusLedCluster
            vendorLabel={vendor}
            modelLabel={modelName}
            width={74}
            leds={[
              { label: 'AC', state: 'ok' },
              { label: 'BAT', state: 'ok' },
              { label: 'BYP', state: 'off' },
            ]}
          />
          <LcmScreenBay
            width={96}
            mode="poe"
            primaryMetric={cfg.defaultVa}
            secondaryMetric={`${chemText} · ${cfg.outletCount}×C13`}
          />
          <VentGrilleBay width={cfg.ventW} fans={0} align="right" />
        </>
      ) : (
        <>
          <PortBank rows={1} density="1u-compact">
            <Rj45Port label="NMC" color="#19A9B8" />
            <UsbCPort label="NUT" color="#58a9e9" />
            {cfg.formFactor !== 'rack-10in' && (
              <SerialPort label="RS232" connected={false} />
            )}
          </PortBank>
          <PortBank
            rows={cfg.u >= 2 ? 2 : 1}
            density="1u-compact"
            align="right"
          >
            {Array.from({ length: cfg.outletCount }).map((_, idx) => (
              <PowerPort key={idx} label={`B${idx + 1}`} color="#4cbc64" />
            ))}
          </PortBank>
          <PsuModuleBay
            index={1}
            width={cfg.formFactor === 'rack-10in' ? 164 : 180}
            watts={cfg.defaultVa}
            inlet="c14"
            status="ok"
            align="right"
          />
        </>
      )}
    </ChassisFrame>
  );
}
