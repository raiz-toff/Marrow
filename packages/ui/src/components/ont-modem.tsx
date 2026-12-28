'use client';

import React from 'react';
import { cn, type DeviceStatus } from '../lib/utils.js';
import { SIGNAL_HEX } from './hardware-defs.js';
import { PortBank } from './port-cassette.js';
import { ChassisFrame, StatusLedCluster } from './chassis-frame.js';
import { PonPort } from './pon-port.js';
import { Rj45Port } from './rj45-port.js';
import { SfpPort } from './sfp-port.js';
import { WirelessPort } from './wireless-port.js';

export type OntPreset = 'xgs-pon-10g' | 'gpon-4p-bridge' | '5g-wwan-cpe';

export interface OntModemProps extends React.ComponentProps<'div'> {
  /** Demarcation hostname (`"ont-01"`, `"cpe-5g-01"`). @default "ont-01" */
  name?: string;
  /** ISP demarcation ONT / 5G modem preset. @default "xgs-pon-10g" */
  preset?: OntPreset;
  /** Static ISP circuit or WAN media spec (`"XGS-PON · 10G"`, `"GPON · 2.5G"`). @default "XGS-PON · 10G" */
  carrier?: string;
  /** Downstream firewall/router WAN handoff (`"fw-01:WAN"`). */
  handoffPeer?: string;
  /** Architectural status LED (`"up"`, `"degraded"`, `"down"`, `"planned"`). @default "up" */
  status?: DeviceStatus;
  /** Show 1-line static demarcation handoff strip beneath chassis. @default true */
  telemetry?: boolean;
  /** Optional custom anodized chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
}

/**
 * FTTH Optical Network Terminal & 5G Demarcation `<OntModem />` — compact fanless
 * desktop appliance composing `<ChassisFrame formFactor="desktop" />` with keyed
 * green `SC/APC` PON fiber and `10G` copper/SFP+ WAN handoff (zero fake dBm telemetry).
 */
export function OntModem({
  name = 'ont-01',
  preset = 'xgs-pon-10g',
  carrier = 'XGS-PON · 10G',
  handoffPeer,
  status = 'up',
  telemetry = true,
  surfaceColor,
  idPrefix,
  className,
  ...divProps
}: OntModemProps) {
  const isDown = status === 'down';
  const modelLabel =
    preset === '5g-wwan-cpe'
      ? '5G-CPE-EXT'
      : preset === 'gpon-4p-bridge'
        ? 'ONT-GPON-4G'
        : 'ONT-XGS-10G';

  const telemetryBar = telemetry ? (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 font-mono text-xs tabular-nums text-card-foreground">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="size-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: SIGNAL_HEX[status] }}
        />
        <span className="whitespace-nowrap font-semibold text-foreground">
          {name}
        </span>
        <span className="truncate text-muted-foreground">{carrier}</span>
      </div>
      <span className="whitespace-nowrap text-muted-foreground">
        {handoffPeer ? `→ ${handoffPeer}` : modelLabel}
      </span>
    </div>
  ) : null;

  return (
    <ChassisFrame
      {...divProps}
      formFactor="desktop"
      desktopSize={preset === 'gpon-4p-bridge' ? 'standard' : 'compact'}
      finned={preset === '5g-wwan-cpe'}
      modelLabel={modelLabel}
      gap={10}
      paddingX={14}
      telemetryBar={telemetryBar}
      surfaceColor={surfaceColor}
      idPrefix={idPrefix}
      className={cn('max-w-md', className)}
    >
      <StatusLedCluster
        vendorLabel="DEMARC"
        modelLabel={modelLabel}
        width={68}
        leds={[
          { label: 'PWR', state: 'ok' },
          {
            label: preset === '5g-wwan-cpe' ? '5G' : 'PON',
            state: isDown ? 'fault' : status === 'degraded' ? 'warn' : 'ok',
          },
          { label: 'LAN', state: isDown ? 'off' : 'active' },
        ]}
      />

      {preset === 'xgs-pon-10g' ? (
        <>
          <PortBank rows={1} density="1u-compact">
            <PonPort
              label="PON"
              status={status}
              color="#4cbc64"
              connected={!isDown}
            />
          </PortBank>
          <PortBank rows={1} density="1u-compact" align="right">
            <Rj45Port label="10G" status={status} color="#19A9B8" />
            <SfpPort
              label="SFP+"
              status={status}
              color="#19A9B8"
              connected={false}
            />
          </PortBank>
        </>
      ) : preset === 'gpon-4p-bridge' ? (
        <>
          <PortBank rows={1} density="1u-compact">
            <PonPort
              label="GPON"
              status={status}
              color="#4cbc64"
              connected={!isDown}
            />
          </PortBank>
          <PortBank rows={1} density="1u-compact" align="right">
            <Rj45Port label="1" status={status} color="#58a9e9" />
            <Rj45Port label="2" connected={false} />
            <Rj45Port label="3" connected={false} />
            <Rj45Port label="4" connected={false} />
          </PortBank>
        </>
      ) : (
        <>
          <PortBank rows={1} density="1u-compact">
            <WirelessPort label="MIMO1" status={status} color="#4cbc64" />
            <WirelessPort label="MIMO2" status={status} color="#4cbc64" />
          </PortBank>
          <PortBank rows={1} density="1u-compact" align="right">
            <Rj45Port label="2.5G" poe="at" status={status} color="#19A9B8" />
          </PortBank>
        </>
      )}
    </ChassisFrame>
  );
}
