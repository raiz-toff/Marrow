'use client';

import React, { useState } from 'react';
import {
  ArrowRightIcon,
  CaretDownIcon,
  CloudIcon,
  CpuIcon,
  DesktopTowerIcon,
  GitForkIcon,
  HardDrivesIcon,
  LightningIcon,
  ShieldCheckIcon,
  WallIcon,
  WifiHighIcon,
  type Icon,
} from '@phosphor-icons/react';
import { cn, type DeviceStatus, type LinkMode } from '../lib/utils.js';
import {
  HW_STROKE,
  HW_STROKE_SUBTLE,
  SIGNAL_HEX,
  getAnodizedSurfaceStyle,
  normalizeNetBoxMedia,
  type CanonicalPortMedia,
} from './hardware-defs.js';
import { type PortVlanPip } from './port-cassette.js';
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

export type DeviceRole =
  | 'switch'
  | 'router'
  | 'firewall'
  | 'server'
  | 'nas'
  | 'ap'
  | 'wan'
  | 'workstation'
  | 'ups';

export interface DeviceNodePortSpec {
  /** Port number or interface label (`1`, `"8"`, `"S1"`, `"WAN"`). */
  port: number | string;
  /** Physical connector media (`"rj45"`, `"sfp+"`, `"qsfp28"`, `"pon"`, `"console"`, `"usb-c"`, `"wireless"`, `"virtual"`). @default "rj45" */
  media?: string;
  /** Connected peer hostname (`"fw-01"`, `"ap-office"`). */
  peer?: string;
  /** Connected peer interface (`"ix0"`, `"eth0"`). */
  peerPort?: string;
  /** Link mode (`"access"`, `"trunk"`, `"routed"`). */
  mode?: LinkMode;
  /** Primary VLAN ID. */
  vlan?: number | string;
  /** Signal hex override. */
  color?: string;
  /** Trunk VLAN segments. */
  vlans?: readonly (PortVlanPip | string)[];
  /** Operational link status. @default "up" */
  status?: DeviceStatus;
  /** Static interface line rate (`"2.5G"`, `"10G"`). */
  speed?: string;
  /** IEEE 802.3 PoE capability class (`"af"`, `"at"`, `"bt"`). */
  poe?: boolean | 'af' | 'at' | 'bt';
  /** Populated/patched port state. @default true */
  connected?: boolean;
}

export interface DeviceNodeProps extends React.ComponentProps<'div'> {
  /** Device hostname or identifier (`"core-sw"`, `"fw-01"`). */
  name: string;
  /** Hardware SKU or subtitle (`"SG3210XHP-M2 · 8× 2.5G PoE+"`, `"CRS317-1G-16S+"`). */
  model?: string;
  /** Primary management IPv4/IPv6 or FQDN (`"10.20.10.2"`). */
  ip?: string;
  /** Architectural device role (`"switch"`, `"router"`, `"firewall"`, `"server"`, `"nas"`, `"ap"`, `"wan"`). @default "switch" */
  role?: DeviceRole | string;
  /** Pre-attentive status LED (`"up"`, `"degraded"`, `"down"`, `"planned"`). @default "up" */
  status?: DeviceStatus;
  /** Optional custom logo or SVG element rendered inside the icon well. */
  icon?: React.ReactNode;
  /** Assigned physical/logical ports revealed when the device node is expanded. */
  ports?: readonly DeviceNodePortSpec[];
  /** Physical port matrix row count when custom `PortBank` is used (`1` or `2`). @default 1 */
  portRows?: 1 | 2;
  /** Controlled expanded state for the inline port strip. */
  expanded?: boolean;
  /** Initial expanded state when uncontrolled. @default false */
  defaultExpanded?: boolean;
  /** Fired when user toggles port expansion. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Optional custom anodized chassis/port-deck finish hex/CSS color (also controllable via `--hw-surface`). */
  surfaceColor?: string;
}

const ROLE_ICON: Record<string, Icon> = {
  switch: GitForkIcon,
  router: GitForkIcon,
  firewall: ShieldCheckIcon,
  wall: WallIcon,
  server: CpuIcon,
  nas: HardDrivesIcon,
  storage: HardDrivesIcon,
  ap: WifiHighIcon,
  wireless: WifiHighIcon,
  wan: CloudIcon,
  cloud: CloudIcon,
  workstation: DesktopTowerIcon,
  ups: LightningIcon,
};

const PORT_COMP_MAP: Record<CanonicalPortMedia, typeof Rj45Port> = {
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

/** Micro 8P8C port-jack glyph used in the hairline expansion trigger. */
function PortJackMicroGlyph() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-muted-foreground"
    >
      <rect
        x="1"
        y="1.5"
        width="10"
        height="9"
        rx="1.8"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M3.2 4.2H8.8V7.2H7.4V8.5H4.6V7.2H3.2V4.2Z"
        fill="currentColor"
        fillOpacity="0.7"
      />
    </svg>
  );
}

function resolvePortPips(port: DeviceNodePortSpec): string[] {
  if (port.vlans && port.vlans.length > 0) {
    return port.vlans
      .slice(0, 5)
      .map((v) => (typeof v === 'string' ? v : v.color));
  }
  if (port.color) return [port.color];
  if (port.connected === false) return [];
  if (port.mode === 'routed' || port.mode === 'tunnel') return ['#19A9B8'];
  return ['#58a9e9'];
}

/**
 * Topology `<DeviceNode />` — tight hugging `w-fit` inline chip at rest (machined icon
 * well with inset `5px` status LED, hostname/IP, and a `1px` vertical hairline port trigger)
 * that unfolds into an inline hardware port strip with VLAN pips and peer labels under each jack.
 */
export function DeviceNode({
  name,
  model,
  ip,
  role = 'switch',
  status = 'up',
  icon,
  ports = [],
  portRows: _portRows = 1,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onExpandedChange,
  surfaceColor,
  children,
  className,
  style,
  ...divProps
}: DeviceNodeProps) {
  const [uncontrolledExpanded, setUncontrolledExpanded] =
    useState(defaultExpanded);
  const isExpanded = controlledExpanded ?? uncontrolledExpanded;

  const toggleExpand = () => {
    const next = !isExpanded;
    if (controlledExpanded === undefined) setUncontrolledExpanded(next);
    onExpandedChange?.(next);
  };

  const RoleGlyph: Icon =
    (role ? ROLE_ICON[role.toLowerCase()] : undefined) ?? CpuIcon;

  const hasPorts = ports.length > 0 || React.Children.count(children) > 0;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const focusedPort =
    hoveredIdx !== null ? (ports[hoveredIdx] ?? null) : (ports[0] ?? null);

  return (
    <div
      {...divProps}
      style={getAnodizedSurfaceStyle(surfaceColor, style)}
      data-device-node=""
      data-expanded={isExpanded ? 'true' : 'false'}
      onMouseLeave={() => setHoveredIdx(null)}
      className={cn(
        'inline-flex flex-col overflow-hidden rounded-2xl border border-border font-sans text-card-foreground select-none transition-colors',
        isExpanded ? 'w-fit max-w-full' : 'w-fit',
        className,
      )}
    >
      {/* Tier-1 Resting Header: Tight Hugging Anodized Chip + 1px Hairline Port Trigger */}
      <div className="flex items-stretch justify-between">
        <div
          onClick={hasPorts ? toggleExpand : undefined}
          className={cn(
            'flex items-center gap-2.5 px-3 py-2 min-w-0',
            hasPorts && 'cursor-pointer',
          )}
        >
          {/* Recessed Machined Icon Well with Inset 5px Hardware LED */}
          <div
            style={{
              backgroundColor:
                'var(--hw-recess, color-mix(in srgb, var(--background) 65%, var(--muted) 35%))',
              borderColor: HW_STROKE_SUBTLE,
            }}
            className="relative flex size-8 shrink-0 items-center justify-center rounded-xl border text-foreground"
          >
            {icon ?? <RoleGlyph className="size-4" />}
            <span
              className="absolute top-1 right-1 size-[5px] rounded-full"
              style={{ backgroundColor: SIGNAL_HEX[status] }}
              aria-label={`Status: ${status}`}
            />
          </div>

          <div className="flex flex-col justify-center gap-0.5 min-w-0 pr-0.5">
            <div className="flex items-baseline gap-2">
              <span className="whitespace-nowrap text-xs font-semibold tracking-tight text-foreground">
                {name}
              </span>
              {isExpanded && role && (
                <span className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                  {role}
                </span>
              )}
            </div>

            {isExpanded && (ip || model) ? (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {ip && (
                  <span className="whitespace-nowrap font-mono text-xs tabular-nums">
                    {ip}
                  </span>
                )}
                {ip && model && <span aria-hidden="true">·</span>}
                {model && <span className="truncate text-xs">{model}</span>}
              </div>
            ) : ip ? (
              <span className="whitespace-nowrap font-mono text-xs tabular-nums text-muted-foreground">
                {ip}
              </span>
            ) : model ? (
              <span className="whitespace-nowrap text-xs text-muted-foreground">
                {model}
              </span>
            ) : null}
          </div>
        </div>

        {hasPorts && (
          <button
            type="button"
            onClick={toggleExpand}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${name} ports`}
            style={{ borderColor: HW_STROKE_SUBTLE }}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 border-l px-2.5 font-mono text-xs tabular-nums text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
              isExpanded && 'text-foreground',
            )}
          >
            <PortJackMicroGlyph />
            {ports.length > 0 && <span>{ports.length}</span>}
            <CaretDownIcon
              className={cn(
                'size-3 text-muted-foreground transition-transform duration-150',
                isExpanded && 'rotate-180',
              )}
            />
          </button>
        )}
      </div>

      {/* Progressive-Disclosure Anodized Port Deck + Flat shadcn Wiring Footer */}
      {isExpanded && hasPorts && (
        <div
          style={{
            borderColor: HW_STROKE,
            boxShadow:
              'inset 0 1px 0 0 var(--hw-bevel, rgba(255, 255, 255, 0.05))',
          }}
          className="flex flex-col border-t"
        >
          <div className="overflow-x-auto px-3 py-3">
            {children ?? (
              <div
                role="list"
                aria-label={`${name} assigned ports`}
                className="inline-flex items-start gap-2"
              >
                {ports.map((p, idx) => {
                  const media = normalizeNetBoxMedia(p.media ?? 'rj45');
                  const Comp = PORT_COMP_MAP[media];
                  const pips = resolvePortPips(p);
                  const isFocused =
                    hoveredIdx === idx || (hoveredIdx === null && idx === 0);

                  return (
                    <div
                      key={`${p.port}-${idx}`}
                      role="listitem"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onFocus={() => setHoveredIdx(idx)}
                      className="group/port flex flex-col items-center gap-1 min-w-12"
                    >
                      {/* Top Silkscreen Port Identifier */}
                      <span
                        className={cn(
                          'font-mono text-xs tabular-nums leading-none transition-colors',
                          isFocused
                            ? 'font-semibold text-foreground'
                            : 'text-muted-foreground',
                        )}
                      >
                        {String(p.port)}
                      </span>

                      {/* Precision Recessed Hardware Connector Bore */}
                      <Comp
                        label={String(p.port)}
                        labelPosition="none"
                        status={p.status ?? 'up'}
                        mode={p.mode}
                        color={p.color}
                        vlans={p.vlans}
                        poe={p.poe}
                        peer={p.peer}
                        peerPort={p.peerPort}
                        speed={p.speed}
                        connected={p.connected ?? true}
                        selected={hoveredIdx === idx}
                      />

                      {/* Pre-Attentive VLAN / Mode Signal Pips */}
                      <div
                        className="flex h-1.5 items-center justify-center gap-0.5"
                        aria-hidden="true"
                      >
                        {pips.length > 0 ? (
                          pips.map((hex, pIdx) => (
                            <span
                              key={pIdx}
                              className={cn(
                                'h-1 rounded-full',
                                pips.length > 1 ? 'w-1.5' : 'w-2.5',
                              )}
                              style={{ backgroundColor: hex }}
                            />
                          ))
                        ) : (
                          <span className="h-1 w-2 rounded-full bg-border" />
                        )}
                      </div>

                      {/* Connected Peer Hostname Directly Under Port */}
                      <span
                        className={cn(
                          'max-w-20 truncate px-0.5 text-center font-mono text-xs tabular-nums leading-tight transition-colors',
                          p.peer
                            ? isFocused
                              ? 'text-foreground'
                              : 'text-muted-foreground'
                            : 'text-muted-foreground/40',
                        )}
                        title={
                          p.peer
                            ? p.peerPort
                              ? `${p.peer}:${p.peerPort}`
                              : p.peer
                            : 'Unpatched'
                        }
                      >
                        {p.peer ?? '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Single 1px Hairline Flat shadcn Static Wiring Readout */}
          {focusedPort && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-3 py-1.5 font-mono text-xs tabular-nums">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-foreground">
                  Port {focusedPort.port}
                </span>
                {focusedPort.speed && (
                  <span className="text-muted-foreground">
                    {focusedPort.speed}
                  </span>
                )}
                {focusedPort.peer ? (
                  <span className="inline-flex items-center gap-1 text-foreground">
                    <ArrowRightIcon className="size-3 shrink-0 text-muted-foreground" />
                    <span>
                      {focusedPort.peer}
                      {focusedPort.peerPort && (
                        <span className="text-muted-foreground">
                          :{focusedPort.peerPort}
                        </span>
                      )}
                    </span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Unpatched</span>
                )}
              </div>

              <div className="flex items-center gap-2 text-muted-foreground">
                {focusedPort.poe && (
                  <span className="inline-flex items-center gap-0.5 text-[#b45309] dark:text-[#f2af54]">
                    <LightningIcon weight="fill" className="size-3" />
                    {focusedPort.poe === 'bt'
                      ? 'PoE++'
                      : focusedPort.poe === 'at'
                        ? 'PoE+'
                        : 'PoE'}
                  </span>
                )}
                {focusedPort.mode === 'trunk' ? (
                  <span className="text-foreground">802.1Q Trunk</span>
                ) : focusedPort.vlan !== undefined ? (
                  <span className="text-foreground">
                    VLAN {focusedPort.vlan}
                  </span>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
