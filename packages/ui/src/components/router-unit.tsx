'use client';

import React, { useContext, useMemo, useState } from 'react';
import {
  ArrowRightIcon,
  ArrowsLeftRightIcon,
  PushPinSimpleIcon,
} from '@phosphor-icons/react';
import { cn, type DeviceStatus, type LinkMode } from '../lib/utils.js';
import {
  RackCabinetSlotContext,
  type CanonicalPortMedia,
  type HardwareFace,
  type HardwareFormFactor,
  type RackUnitHeight,
} from './hardware-defs.js';
import { PortBank, type PortVlanPip } from './port-cassette.js';
import {
  ChassisFrame,
  LcmScreenBay,
  PsuModuleBay,
  StatusLedCluster,
  VentGrilleBay,
} from './chassis-frame.js';
import { Rj45Port } from './rj45-port.js';
import { SfpPort } from './sfp-port.js';
import { QsfpPort } from './qsfp-port.js';
import { PonPort } from './pon-port.js';
import { ConsolePort } from './console-port.js';
import { UsbCPort } from './usb-c-port.js';
import { SerialPort } from './serial-port.js';
import { PowerPort } from './power-port.js';
import { WirelessPort } from './wireless-port.js';
import { VirtualPort } from './virtual-port.js';

export type RouterPreset =
  | 'edge-1u-12x-sfp28-2x-qsfp28'
  | 'isp-1u-pon-border'
  | 'core-2u-carrier'
  | '10in-micro-core';

export interface RouterPortAssignment {
  /** Port ID (`"S1"`..`"S16"`, `"Q1"`..`"Q4"`, `"PON1"`, `"1"`..`"8"`). */
  port: number | string;
  /** Routing protocol / VRF / BGP ASN (`"eBGP AS64512"`, `"OSPF Area 0"`, `"IXP Peering"`). */
  protocol?: string;
  /** Interface IP / CIDR (`"198.51.100.2/31"`). */
  cidr?: string;
  /** Connected peer router or ISP. */
  peer?: string;
  /** Peer interface. */
  peerPort?: string;
  /** Link mode. @default "routed" */
  mode?: LinkMode;
  /** Signal color override. */
  color?: string;
  /** Trunk sub-interface VLANs. */
  vlans?: readonly (PortVlanPip | string)[];
  /** Operational status. @default "up" */
  status?: DeviceStatus;
  /** Line rate (`"10G"`, `"25G"`, `"100G"`). */
  speed?: string;
  /** Active link flag. */
  connected?: boolean;
}

export interface RouterUnitProps extends React.ComponentProps<'div'> {
  /** Edge / core router hardware preset. @default "edge-1u-12x-sfp28-2x-qsfp28" */
  preset?: RouterPreset;
  /** Local BGP ASN or router ID shown on LCM (`"AS65010"`). */
  asn?: string;
  /** Front or rear chassis face. @default "front" */
  face?: HardwareFace;
  /** Vendor silkscreen stamp. @default "MARROW" */
  vendor?: string;
  /** Model silkscreen override. */
  model?: string;
  /** Sparse per-port BGP/WAN assignments. */
  ports?: readonly RouterPortAssignment[];
  /** Mark unassigned ports active (`true`) or idle (`false`). @default false */
  defaultConnected?: boolean;
  /** Render `#10-32` rack ear screws. @default true */
  mounted?: boolean;
  /** Show 1-line routing telemetry strip beneath the chassis. @default true */
  telemetry?: boolean;
  /** Optional custom anodized chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
  /** Fired when a router port is clicked/pinned. */
  onSelectPort?: (port: RouterPortAssignment) => void;
}

interface RouterBankDef {
  id: string;
  media: CanonicalPortMedia;
  rows: 1 | 2;
  labels: readonly string[];
  defaultProto?: string;
  defaultColor?: string;
  align?: 'left' | 'right';
}

interface RouterPresetSpec {
  formFactor: HardwareFormFactor;
  u: RackUnitHeight;
  model: string;
  hasLcm?: boolean;
  gap: number;
  paddingX: number;
  frontBanks: readonly RouterBankDef[];
  backFans: 2 | 4;
  backWatts: string;
}

const ROUTER_PRESETS: Record<RouterPreset, RouterPresetSpec> = {
  'edge-1u-12x-sfp28-2x-qsfp28': {
    formFactor: 'rack-19in',
    u: 1,
    model: 'CCR-2216-100G',
    hasLcm: true,
    gap: 10,
    paddingX: 14,
    frontBanks: [
      { id: 'con', media: 'console', rows: 1, labels: ['CON'], defaultProto: 'RS-232' },
      { id: 'mgmt', media: 'rj45', rows: 1, labels: ['MGMT'], defaultProto: 'VRF-MGMT', defaultColor: '#f2af54' },
      {
        id: 'sfp28-a',
        media: 'sfp+',
        rows: 2,
        labels: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'],
        defaultProto: '25G-BGP',
        defaultColor: '#19A9B8',
      },
      {
        id: 'sfp28-b',
        media: 'sfp+',
        rows: 2,
        labels: ['S7', 'S8', 'S9', 'S10', 'S11', 'S12'],
        defaultProto: '25G-BGP',
        defaultColor: '#19A9B8',
      },
      {
        id: 'qsfp28',
        media: 'qsfp28',
        rows: 1,
        labels: ['Q1', 'Q2'],
        defaultProto: '100G-IXP',
        defaultColor: '#4cbc64',
        align: 'right',
      },
    ],
    backFans: 4,
    backWatts: '550W',
  },
  'isp-1u-pon-border': {
    formFactor: 'rack-19in',
    u: 1,
    model: 'BNG-XGS-1U',
    gap: 10,
    paddingX: 14,
    frontBanks: [
      { id: 'con', media: 'usb-c', rows: 1, labels: ['USB'], defaultProto: 'OOB' },
      {
        id: 'pon',
        media: 'pon',
        rows: 1,
        labels: ['PON1', 'PON2'],
        defaultProto: 'XGS-PON',
        defaultColor: '#4cbc64',
      },
      {
        id: 'ge',
        media: 'rj45',
        rows: 2,
        labels: ['1', '2', '3', '4', '5', '6', '7', '8'],
        defaultProto: 'ROUTED',
        defaultColor: '#58a9e9',
      },
      {
        id: 'sfp',
        media: 'sfp+',
        rows: 1,
        labels: ['S1', 'S2', 'S3', 'S4'],
        defaultProto: '10G-WAN',
        defaultColor: '#19A9B8',
        align: 'right',
      },
    ],
    backFans: 4,
    backWatts: '450W',
  },
  'core-2u-carrier': {
    formFactor: 'rack-19in',
    u: 2,
    model: 'MX-204-CORE',
    hasLcm: true,
    gap: 12,
    paddingX: 16,
    frontBanks: [
      {
        id: 'oob',
        media: 'console',
        rows: 2,
        labels: ['CON', 'AUX'],
        defaultProto: 'OOB',
      },
      {
        id: 'sfp28',
        media: 'sfp+',
        rows: 2,
        labels: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
        defaultProto: 'MPLS-PE',
        defaultColor: '#19A9B8',
      },
      {
        id: 'qsfp28',
        media: 'qsfp28',
        rows: 2,
        labels: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8'],
        defaultProto: '400G-CORE',
        defaultColor: '#4cbc64',
        align: 'right',
      },
    ],
    backFans: 4,
    backWatts: '1100W',
  },
  '10in-micro-core': {
    formFactor: 'rack-10in',
    u: 1,
    model: 'RB-5009-10G',
    gap: 8,
    paddingX: 12,
    frontBanks: [
      { id: 'usb', media: 'usb-c', rows: 1, labels: ['USB'], defaultProto: 'OOB' },
      {
        id: 'eth',
        media: 'rj45',
        rows: 1,
        labels: ['1', '2', '3', '4'],
        defaultProto: '2.5G-ROUTED',
        defaultColor: '#58a9e9',
      },
      {
        id: 'sfp',
        media: 'sfp+',
        rows: 1,
        labels: ['S1', 'S2', 'S3', 'S4'],
        defaultProto: '10G-CORE',
        defaultColor: '#19A9B8',
        align: 'right',
      },
    ],
    backFans: 2,
    backWatts: '180W',
  },
};

const PORT_BY_MEDIA: Record<CanonicalPortMedia, typeof Rj45Port> = {
  rj45: Rj45Port,
  'sfp+': SfpPort,
  qsfp28: QsfpPort,
  pon: PonPort,
  console: ConsolePort,
  'usb-c': UsbCPort,
  serial: SerialPort,
  power: PowerPort,
  wireless: WirelessPort,
  virtual: VirtualPort,
};

/**
 * Core / Edge WAN & BGP Peering `<RouterUnit />` (`1U`, `2U` carrier, and `10"` mini-rack),
 * composed strictly from `<ChassisFrame />` + interior SVG `<g>` bays.
 */
export function RouterUnit({
  preset = 'edge-1u-12x-sfp28-2x-qsfp28',
  asn = 'AS65010',
  face = 'front',
  vendor = 'MARROW',
  model,
  ports = [],
  defaultConnected = false,
  mounted = true,
  telemetry = true,
  idPrefix,
  onSelectPort,
  className,
  ...divProps
}: RouterUnitProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const effFace = rackSlot ? rackSlot.activeFace : face;
  const cfg = ROUTER_PRESETS[preset];
  const modelName = model ?? cfg.model;

  const lookup = useMemo(() => {
    const map = new Map<string, RouterPortAssignment>();
    for (const p of ports) map.set(String(p.port), p);
    return map;
  }, [ports]);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  const allPorts = useMemo(() => {
    const list: Array<{
      id: string;
      mediaLabel: string;
      assignment: RouterPortAssignment;
    }> = [];
    for (const bank of cfg.frontBanks) {
      const Comp = PORT_BY_MEDIA[bank.media];
      for (const lbl of bank.labels) {
        const custom = lookup.get(lbl);
        const hasData = Boolean(
          custom &&
            (custom.peer ||
              custom.protocol ||
              custom.cidr ||
              custom.color ||
              custom.connected !== undefined),
        );
        const connected =
          custom?.connected ??
          (hasData
            ? true
            : bank.media === 'console' || bank.media === 'usb-c'
              ? false
              : defaultConnected);
        list.push({
          id: lbl,
          mediaLabel: Comp.portSpec.mediaLabel,
          assignment: {
            port: lbl,
            protocol: custom?.protocol ?? bank.defaultProto,
            cidr: custom?.cidr,
            peer: custom?.peer,
            peerPort: custom?.peerPort,
            mode: custom?.mode ?? 'routed',
            color:
              custom?.color ?? (connected ? bank.defaultColor : undefined),
            vlans: custom?.vlans,
            status: custom?.status ?? 'up',
            speed:
              custom?.speed ??
              (bank.media === 'qsfp28'
                ? '100G'
                : bank.media === 'sfp+'
                  ? '25G'
                  : '10G'),
            connected,
          },
        });
      }
    }
    return list;
  }, [cfg, lookup, defaultConnected]);

  const firstActive = useMemo(
    () =>
      (allPorts.find((p) => p.assignment.connected) ?? allPorts[0])?.id ??
      null,
    [allPorts],
  );
  const activeId = hoveredId ?? pinnedId ?? firstActive;
  const focused = allPorts.find((p) => p.id === activeId) ?? null;

  const telemetryBar =
    telemetry && !rackSlot && effFace === 'front' && focused ? (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-1.5 text-xs text-card-foreground">
        <div className="flex items-center gap-2 min-w-0">
          {pinnedId === focused.id && (
            <PushPinSimpleIcon
              weight="fill"
              className="size-3 shrink-0 text-foreground"
            />
          )}
          <ArrowsLeftRightIcon className="size-3.5 shrink-0 text-[#0B7480] dark:text-[#19A9B8]" />
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {focused.id}
          </span>
          {focused.assignment.protocol && (
            <span className="rounded-lg bg-muted px-1.5 py-0.5 font-mono text-xs tabular-nums text-foreground">
              {focused.assignment.protocol}
            </span>
          )}
          {focused.assignment.cidr && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {focused.assignment.cidr}
            </span>
          )}
          {focused.assignment.peer && (
            <span className="inline-flex items-center gap-1.5 truncate text-foreground">
              <ArrowRightIcon className="size-3 shrink-0 text-muted-foreground" />
              <span className="font-medium truncate">
                {focused.assignment.peer}
              </span>
              {focused.assignment.peerPort && (
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  :{focused.assignment.peerPort}
                </span>
              )}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
          <span>{asn}</span>
          <span>
            {focused.assignment.speed} · {focused.mediaLabel}
          </span>
        </div>
      </div>
    ) : null;

  return (
    <ChassisFrame
      {...divProps}
      onMouseLeave={() => setHoveredId(null)}
      formFactor={cfg.formFactor}
      u={cfg.u}
      face={effFace}
      mounted={mounted}
      modelLabel={modelName}
      gap={cfg.gap}
      paddingX={cfg.paddingX}
      telemetryBar={telemetryBar}
      idPrefix={idPrefix}
      className={cn(className)}
    >
      {effFace === 'front' ? (
        <>
          <StatusLedCluster
            vendorLabel={vendor}
            modelLabel={modelName}
            width={72}
            leds={[
              { label: 'SYS', state: 'ok' },
              { label: 'BGP', state: 'active' },
              { label: 'PSU', state: 'ok' },
            ]}
          />
          {cfg.hasLcm && (
            <LcmScreenBay
              width={92}
              mode="routing"
              primaryMetric={asn}
              secondaryMetric="BGP · ROUTER"
            />
          )}
          {cfg.frontBanks.map((bank) => {
            const Comp = PORT_BY_MEDIA[bank.media];
            return (
              <PortBank
                key={bank.id}
                rows={bank.rows}
                density="1u-compact"
                align={bank.align}
              >
                {bank.labels.map((lbl) => {
                  const rec = allPorts.find((p) => p.id === lbl)!;
                  const a = rec.assignment;
                  return (
                    <Comp
                      key={lbl}
                      label={lbl}
                      status={a.status}
                      mode={a.mode}
                      color={a.color}
                      vlans={a.vlans}
                      peer={a.peer}
                      peerPort={a.peerPort}
                      speed={a.speed}
                      connected={a.connected}
                      onMouseEnter={() => setHoveredId(lbl)}
                      onFocus={() => setHoveredId(lbl)}
                      onClick={() => {
                        setPinnedId((prev) => (prev === lbl ? null : lbl));
                        onSelectPort?.(a);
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
            width={cfg.formFactor === 'rack-10in' ? 210 : 480}
            fans={cfg.backFans}
          />
          <PsuModuleBay
            index={cfg.formFactor === 'rack-10in' ? 1 : 2}
            width={cfg.formFactor === 'rack-10in' ? 176 : 184}
            watts={cfg.backWatts}
            inlet="c14"
            align="right"
          />
          {cfg.formFactor !== 'rack-10in' && (
            <PsuModuleBay
              index={1}
              width={184}
              watts={cfg.backWatts}
              inlet="c14"
              align="right"
            />
          )}
        </>
      )}
    </ChassisFrame>
  );
}
