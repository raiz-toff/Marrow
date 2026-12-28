'use client';

import React, { useContext, useMemo, useState } from 'react';
import {
  ArrowRightIcon,
  PushPinSimpleIcon,
  ShieldCheckIcon,
} from '@phosphor-icons/react';
import { cn, type DeviceStatus, type LinkMode } from '../lib/utils.js';
import {
  RackCabinetSlotContext,
  normalizeNetBoxMedia,
  type CanonicalPortMedia,
  type HardwareFace,
  type HardwareFormFactor,
  type PortAnchorMap,
  type RackUnitHeight,
} from './hardware-defs.js';
import {
  PortBank,
  computePortBankLayout,
  type PortVlanPip,
} from './port-cassette.js';
import {
  ChassisFrame,
  LcmScreenBay,
  PsuModuleBay,
  StatusLedCluster,
  VentGrilleBay,
  resolveChassisEnvelope,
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

export type FirewallPreset =
  | 'enterprise-1u-ha'
  | 'half-rack-6p'
  | '10in-gateway-6p'
  | 'desktop-fanless-6p';

export interface FirewallPortAssignment {
  /** Port label (`"WAN1"`, `"WAN2"`, `"HA1"`, `"MGMT"`, `"1"`..`"16"`, `"S1"`..`"S8"`). */
  port: number | string;
  /** Security zone (`"UNTRUST"`, `"TRUST"`, `"DMZ"`, `"HA-SYNC"`). */
  zone?: string;
  /** Connected peer hostname. */
  peer?: string;
  /** Connected peer interface. */
  peerPort?: string;
  /** Link mode (`"routed"`, `"trunk"`, `"access"`, `"tunnel"`). */
  mode?: LinkMode;
  /** VLAN ID. */
  vlan?: number | string;
  /** Signal hex override. */
  color?: string;
  /** Tagged VLANs. */
  vlans?: readonly (PortVlanPip | string)[];
  /** Operational link status. @default "up" */
  status?: DeviceStatus;
  /** Line rate (`"2.5G"`, `"10G"`, `"40G"`). */
  speed?: string;
  /** Active link flag. @default true */
  connected?: boolean;
}

export interface FirewallUnitProps extends React.ComponentProps<'div'> {
  /** Hardware security appliance preset. @default "enterprise-1u-ha" */
  preset?: FirewallPreset;
  /** High-availability cluster role (`"active"`, `"standby"`, `"standalone"`). @default "active" */
  haState?: 'active' | 'standby' | 'standalone';
  /** Static HA or Virtual IP label displayed on enterprise LCM (`"VIP 10.10.0.1"`, `"HA · VRRP"`). */
  haLabel?: string;
  /** Front I/O or rear redundant PSU/cooling face. @default "front" */
  face?: HardwareFace;
  /** Vendor stamp. @default "MARROW" */
  vendor?: string;
  /** Model stamp override. */
  model?: string;
  /** Sparse per-port security zone & peer assignments. */
  ports?: readonly FirewallPortAssignment[];
  /** Mark unassigned ports active (`true`) or idle (`false`). @default false */
  defaultConnected?: boolean;
  /** Render `#10-32` rack ear screws. @default true */
  mounted?: boolean;
  /** Show 1-line security zone & interface telemetry bar. @default true */
  telemetry?: boolean;
  /** Optional custom anodized chassis finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
  /** Deterministic SVG ID prefix. */
  idPrefix?: string;
  /** Fired when a firewall port is clicked/pinned. */
  onSelectPort?: (port: FirewallPortAssignment) => void;
}

interface FirewallBankDef {
  id: string;
  media: CanonicalPortMedia;
  rows: 1 | 2;
  labels: readonly string[];
  defaultZone?: string;
  defaultColor?: string;
  align?: 'left' | 'right';
}

interface FirewallPresetSpec {
  formFactor: HardwareFormFactor;
  span: 'full' | 'half';
  u: RackUnitHeight;
  finned?: boolean;
  model: string;
  hasLcm?: boolean;
  gap: number;
  paddingX: number;
  frontBanks: readonly FirewallBankDef[];
  backPsuCount: 1 | 2;
  backInlet: 'c14' | 'dc-terminal';
  backWatts: string;
  backVentWidth: number;
}

const FIREWALL_PRESETS: Record<FirewallPreset, FirewallPresetSpec> = {
  'enterprise-1u-ha': {
    formFactor: 'rack-19in',
    span: 'full',
    u: 1,
    model: 'NGFW-5400',
    hasLcm: true,
    gap: 10,
    paddingX: 14,
    frontBanks: [
      {
        id: 'oob',
        media: 'console',
        rows: 1,
        labels: ['CON'],
        defaultZone: 'OOB',
        defaultColor: '#19A9B8',
      },
      {
        id: 'ha-mgmt',
        media: 'rj45',
        rows: 2,
        labels: ['MGMT', 'HA1'],
        defaultZone: 'HA-MGMT',
        defaultColor: '#f2af54',
      },
      {
        id: 'copper-zones',
        media: 'rj45',
        rows: 2,
        labels: ['1', '2', '3', '4', '5', '6', '7', '8'],
        defaultZone: 'TRUST',
        defaultColor: '#58a9e9',
      },
      {
        id: 'sfp-zones',
        media: 'sfp+',
        rows: 2,
        labels: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
        defaultZone: 'DMZ/WAN',
        defaultColor: '#19A9B8',
      },
      {
        id: 'qsfp-ha',
        media: 'qsfp28',
        rows: 1,
        labels: ['HA2', 'UP1'],
        defaultZone: 'FABRIC',
        defaultColor: '#4cbc64',
        align: 'right',
      },
    ],
    backPsuCount: 2,
    backInlet: 'c14',
    backWatts: '650W',
    backVentWidth: 440,
  },
  'half-rack-6p': {
    formFactor: 'rack-19in',
    span: 'half',
    u: 1,
    model: 'FW-VP4630',
    gap: 8,
    paddingX: 12,
    frontBanks: [
      {
        id: 'con',
        media: 'usb-c',
        rows: 1,
        labels: ['CON'],
        defaultZone: 'OOB',
      },
      {
        id: 'igc',
        media: 'rj45',
        rows: 1,
        labels: ['WAN', 'LAN', 'OPT1', 'OPT2'],
        defaultZone: 'ROUTED',
        defaultColor: '#58a9e9',
      },
      {
        id: 'ix',
        media: 'sfp+',
        rows: 1,
        labels: ['S1', 'S2'],
        defaultZone: '10G-CORE',
        defaultColor: '#19A9B8',
        align: 'right',
      },
    ],
    backPsuCount: 1,
    backInlet: 'dc-terminal',
    backWatts: '120W',
    backVentWidth: 220,
  },
  '10in-gateway-6p': {
    formFactor: 'rack-10in',
    span: 'full',
    u: 1,
    model: 'GW-10IN',
    gap: 8,
    paddingX: 12,
    frontBanks: [
      {
        id: 'pon-wan',
        media: 'pon',
        rows: 1,
        labels: ['PON'],
        defaultZone: 'ISP-WAN',
        defaultColor: '#4cbc64',
      },
      {
        id: 'lan',
        media: 'rj45',
        rows: 1,
        labels: ['1', '2', '3', '4'],
        defaultZone: 'TRUST',
        defaultColor: '#58a9e9',
      },
      {
        id: 'sfp',
        media: 'sfp+',
        rows: 1,
        labels: ['S1', 'S2'],
        defaultZone: 'TRUNK',
        defaultColor: '#19A9B8',
        align: 'right',
      },
    ],
    backPsuCount: 1,
    backInlet: 'c14',
    backWatts: '150W',
    backVentWidth: 220,
  },
  'desktop-fanless-6p': {
    formFactor: 'desktop',
    span: 'full',
    u: 1,
    finned: true,
    model: 'FW-VAULT-6P',
    gap: 8,
    paddingX: 12,
    frontBanks: [
      {
        id: 'con',
        media: 'console',
        rows: 1,
        labels: ['CON'],
        defaultZone: 'OOB',
      },
      {
        id: 'eth',
        media: 'rj45',
        rows: 1,
        labels: ['WAN1', 'WAN2', 'LAN1', 'LAN2'],
        defaultZone: 'ROUTED',
        defaultColor: '#58a9e9',
      },
      {
        id: 'wwan',
        media: 'wireless',
        rows: 1,
        labels: ['5G1', '5G2'],
        defaultZone: 'WWAN-LTE',
        defaultColor: '#f2af54',
        align: 'right',
      },
    ],
    backPsuCount: 1,
    backInlet: 'dc-terminal',
    backWatts: '90W',
    backVentWidth: 240,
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

/** Compute deterministic chassis-space port bore coordinates for `<FirewallUnit />`. */
export function resolveFirewallPortAnchors(
  preset: FirewallPreset = 'enterprise-1u-ha',
): PortAnchorMap {
  const cfg = FIREWALL_PRESETS[preset];
  const env = resolveChassisEnvelope({
    formFactor: cfg.formFactor,
    span: cfg.span,
    u: cfg.u,
    finned: cfg.finned,
  });

  let leftCursor = env.bodyX + cfg.paddingX + 64 + cfg.gap;
  if (cfg.hasLcm) leftCursor += 88 + cfg.gap;
  let rightCursor = env.bodyX + env.bodyW - cfg.paddingX;
  const anchors: PortAnchorMap = {};
  let idx = 1;

  for (const bank of cfg.frontBanks) {
    const Comp = PORT_BY_MEDIA[normalizeNetBoxMedia(bank.media)];
    const items = bank.labels.map((lbl) => <Comp key={lbl} label={lbl} />);
    const layout = computePortBankLayout({
      items,
      rows: bank.rows,
      density: '1u-compact',
      framed: false,
    });
    let slotX: number;
    if (bank.align === 'right') {
      rightCursor -= layout.viewW;
      slotX = rightCursor;
      rightCursor -= cfg.gap;
    } else {
      slotX = leftCursor;
      leftCursor += layout.viewW + cfg.gap;
    }
    const slotY =
      env.bodyY + Math.max(0, (env.bezelHeight - layout.viewH) / 2);
    for (const [id, a] of Object.entries(layout.anchors)) {
      anchors[id] = {
        ...a,
        index: idx++,
        x: slotX + a.x,
        y: slotY + a.y,
        face: 'front',
      };
    }
  }
  return anchors;
}

/**
 * Network Security & HA `<FirewallUnit />` — Layer 3 rack/half-rack/10-inch/desktop
 * security appliance composed strictly from `<ChassisFrame />` + interior SVG bays.
 */
export function FirewallUnit({
  preset = 'enterprise-1u-ha',
  haState = 'active',
  haLabel,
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
}: FirewallUnitProps) {
  const rackSlot = useContext(RackCabinetSlotContext);
  const effFace = rackSlot ? rackSlot.activeFace : face;
  const cfg = FIREWALL_PRESETS[preset];
  const modelName = model ?? cfg.model;

  const lookup = useMemo(() => {
    const map = new Map<string, FirewallPortAssignment>();
    for (const p of ports) map.set(String(p.port), p);
    return map;
  }, [ports]);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  const allPorts = useMemo(() => {
    const list: Array<{
      id: string;
      mediaLabel: string;
      assignment: FirewallPortAssignment;
    }> = [];
    for (const bank of cfg.frontBanks) {
      const Comp = PORT_BY_MEDIA[bank.media];
      for (const lbl of bank.labels) {
        const custom = lookup.get(lbl);
        const hasData = Boolean(
          custom &&
            (custom.peer ||
              custom.zone ||
              custom.vlan !== undefined ||
              custom.color ||
              custom.vlans?.length ||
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
            zone: custom?.zone ?? bank.defaultZone,
            peer: custom?.peer,
            peerPort: custom?.peerPort,
            mode: custom?.mode ?? 'routed',
            vlan: custom?.vlan,
            color:
              custom?.color ?? (connected ? bank.defaultColor : undefined),
            vlans: custom?.vlans,
            status: custom?.status ?? 'up',
            speed:
              custom?.speed ??
              (bank.media === 'qsfp28'
                ? '40G'
                : bank.media === 'sfp+'
                  ? '10G'
                  : '2.5G'),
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

  const haLedState =
    haState === 'active' ? 'ok' : haState === 'standby' ? 'warn' : 'active';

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
          <ShieldCheckIcon
            weight="fill"
            className="size-3.5 shrink-0 text-[#1f883d] dark:text-[#4cbc64]"
          />
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {focused.id}
          </span>
          {focused.assignment.zone && (
            <span className="rounded-lg bg-muted px-1.5 py-0.5 font-mono text-xs tabular-nums text-foreground">
              {focused.assignment.zone}
            </span>
          )}
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {focused.assignment.speed} · {focused.mediaLabel}
          </span>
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
          <span>HA {haState.toUpperCase()}</span>
          {focused.assignment.vlan !== undefined && (
            <span className="rounded-lg bg-muted px-1.5 py-0.5 text-foreground">
              VLAN {focused.assignment.vlan}
            </span>
          )}
        </div>
      </div>
    ) : null;

  return (
    <ChassisFrame
      {...divProps}
      onMouseLeave={() => setHoveredId(null)}
      formFactor={cfg.formFactor}
      span={cfg.span}
      u={cfg.u}
      face={effFace}
      finned={cfg.finned}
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
            width={64}
            leds={[
              { label: 'PWR', state: 'ok' },
              { label: 'HA', state: haLedState },
              { label: 'ALM', state: 'off' },
            ]}
          />
          {cfg.hasLcm && (
            <LcmScreenBay
              width={88}
              mode="ha"
              primaryMetric={haState.toUpperCase()}
              secondaryMetric={haLabel ?? 'HA · VRRP'}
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
            width={cfg.backVentWidth}
            fans={cfg.finned ? 0 : 3}
          />
          {Array.from({ length: cfg.backPsuCount }).map((_, idx) => (
            <PsuModuleBay
              key={idx}
              index={cfg.backPsuCount - idx}
              width={cfg.span === 'half' || cfg.formFactor !== 'rack-19in' ? 172 : 184}
              watts={cfg.backWatts}
              inlet={cfg.backInlet}
              align="right"
            />
          ))}
        </>
      )}
    </ChassisFrame>
  );
}
