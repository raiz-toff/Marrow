'use client';

import React from 'react';
import {
  ArrowsSplitIcon,
  CloudIcon,
  HardDriveIcon,
  HardDrivesIcon,
  LaptopIcon,
  ShareNetworkIcon,
  ShieldCheckIcon,
  type Icon,
} from '@phosphor-icons/react';
import { cn, type DeviceStatus } from '../lib/utils.js';
import { CableBadge, type CableBadgeProps } from './cable-badge.js';

export type DeviceRole =
  | 'host'
  | 'server'
  | 'switch'
  | 'router'
  | 'firewall'
  | 'cloud'
  | 'storage'
  | 'endpoint'
  | string;

export interface InlineDevice {
  name: string;
  role?: DeviceRole;
  /** Custom SVG markup, an image URL (e.g. /icons/cisco/router.svg), or React icon element */
  icon?: React.ReactNode | string;
  port?: string;
  ip?: string;
  status?: DeviceStatus;
}

export type InlineCable = CableBadgeProps;

export interface DeviceLinkProps {
  from: InlineDevice;
  to: InlineDevice;
  cable?: CableBadgeProps;
  variant?: 'card' | 'inline';
  className?: string;
}

const ROLE_ICONS: Record<string, Icon> = {
  host: LaptopIcon,
  endpoint: LaptopIcon,
  server: HardDrivesIcon,
  switch: ShareNetworkIcon,
  router: ArrowsSplitIcon,
  firewall: ShieldCheckIcon,
  cloud: CloudIcon,
  storage: HardDriveIcon,
};

const STATUS_LED: Record<DeviceStatus, string> = {
  up: 'bg-emerald-500',
  degraded: 'bg-amber-500',
  down: 'bg-rose-500',
  planned: 'bg-zinc-500',
  unknown: 'bg-zinc-500',
};

const STATUS_COLOR: Record<DeviceStatus, string> = {
  up: '#4cbc64',
  degraded: '#f2af54',
  down: '#fc7145',
  planned: '#71717a',
  unknown: '#71717a',
};

function renderDeviceIcon(
  icon: React.ReactNode | string | undefined,
  role: string | undefined,
  className?: string,
): React.ReactNode {
  if (React.isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === 'string') {
    const trimmed = icon.trim();
    if (trimmed.startsWith('<svg')) {
      return (
        <span
          className={cn(
            'inline-flex items-center justify-center shrink-0 [&>svg]:size-full [&>svg]:max-h-full [&>svg]:max-w-full',
            className,
          )}
          dangerouslySetInnerHTML={{ __html: trimmed }}
        />
      );
    }
    if (
      trimmed.startsWith('/') ||
      trimmed.startsWith('http') ||
      trimmed.startsWith('data:') ||
      trimmed.endsWith('.svg') ||
      trimmed.endsWith('.png') ||
      trimmed.endsWith('.webp')
    ) {
      return (
        <img
          src={trimmed}
          alt=""
          aria-hidden="true"
          className={cn('object-contain shrink-0 max-h-full max-w-full', className)}
        />
      );
    }
  }

  const RoleIcon = (role && ROLE_ICONS[role]) || HardDrivesIcon;
  return <RoleIcon className={cn('shrink-0 text-muted-foreground', className)} />;
}

export function DeviceLink({
  from,
  to,
  cable = {},
  variant = 'card',
  className,
}: DeviceLinkProps) {
  const fromStatus = from.status ?? 'up';
  const toStatus = to.status ?? 'up';

  if (variant === 'inline') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-2 px-2.5 py-1 rounded-2xl border border-border bg-card text-xs font-sans text-foreground align-middle select-none',
          className,
        )}
      >
        {/* Host A */}
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span
            className={cn('size-2 rounded-full shrink-0', STATUS_LED[fromStatus])}
            style={{ backgroundColor: STATUS_COLOR[fromStatus] }}
            aria-hidden="true"
          />
          {renderDeviceIcon(from.icon, from.role, 'size-3.5')}
          <span>{from.name}</span>
          {from.port && (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {from.port}
            </span>
          )}
        </span>

        {/* Cable connection composed directly via CableBadge */}
        <CableBadge {...cable} variant="pill" />

        {/* Host B */}
        <span className="inline-flex items-center gap-1.5 font-medium">
          {to.port && (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {to.port}
            </span>
          )}
          {renderDeviceIcon(to.icon, to.role, 'size-3.5')}
          <span>{to.name}</span>
          <span
            className={cn('size-2 rounded-full shrink-0', STATUS_LED[toStatus])}
            style={{ backgroundColor: STATUS_COLOR[toStatus] }}
            aria-hidden="true"
          />
        </span>
      </span>
    );
  }

  // Variant: card (stand-alone micro topology block, base-rhea rounded-2xl -> rounded-xl)
  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-between gap-4 px-4 py-3 rounded-2xl border border-border bg-card text-foreground font-sans select-none overflow-hidden max-w-full',
        className,
      )}
    >
      {/* Device A (max 3 scan points: icon+status, name, IP or role) */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="relative flex items-center justify-center size-10 rounded-xl border border-border bg-muted/40 text-foreground p-1.5">
          {renderDeviceIcon(from.icon, from.role, 'size-5')}
          <span
            className={cn(
              'absolute -top-1 -right-1 size-2.5 rounded-full ring-2 ring-card',
              STATUS_LED[fromStatus],
            )}
            style={{ backgroundColor: STATUS_COLOR[fromStatus] }}
            title={`Status: ${fromStatus}`}
          />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-foreground">{from.name}</span>
          {from.ip ? (
            <span className="font-mono text-xs text-muted-foreground tabular-nums mt-0.5">
              {from.ip}
            </span>
          ) : from.role ? (
            <span className="text-xs text-muted-foreground capitalize mt-0.5">
              {from.role}
            </span>
          ) : null}
        </div>
      </div>

      {/* Interconnect Cable with Ports and composed CableBadge */}
      <div className="flex flex-col items-center justify-center flex-1 min-w-[120px] px-2">
        <div className="flex items-center justify-between w-full text-xs font-mono text-muted-foreground tabular-nums mb-1 px-1">
          <span>{from.port || 'port'}</span>
          <span>{to.port || 'port'}</span>
        </div>

        <CableBadge {...cable} variant="wire" />

        {cable.mode && cable.mode !== 'trunk' && cable.mode !== 'tunnel' && (
          <span className="text-xs text-muted-foreground capitalize mt-1">
            {cable.mode}
          </span>
        )}
      </div>

      {/* Device B (max 3 scan points: icon+status, name, IP or role) */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex flex-col text-right">
          <span className="text-sm font-semibold text-foreground">{to.name}</span>
          {to.ip ? (
            <span className="font-mono text-xs text-muted-foreground tabular-nums mt-0.5">
              {to.ip}
            </span>
          ) : to.role ? (
            <span className="text-xs text-muted-foreground capitalize mt-0.5">
              {to.role}
            </span>
          ) : null}
        </div>
        <div className="relative flex items-center justify-center size-10 rounded-xl border border-border bg-muted/40 text-foreground p-1.5">
          {renderDeviceIcon(to.icon, to.role, 'size-5')}
          <span
            className={cn(
              'absolute -top-1 -right-1 size-2.5 rounded-full ring-2 ring-card',
              STATUS_LED[toStatus],
            )}
            style={{ backgroundColor: STATUS_COLOR[toStatus] }}
            title={`Status: ${toStatus}`}
          />
        </div>
      </div>
    </div>
  );
}
