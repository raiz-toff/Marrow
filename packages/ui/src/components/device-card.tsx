'use client';

import React from 'react';
import {
  Cloud,
  Cpu,
  HardDrive,
  Laptop,
  Network,
  Router,
  Server,
  Shield,
  type LucideIcon,
} from 'lucide-react';
import { cn, type DeviceStatus } from '../lib/utils.js';

export interface DeviceSpecItem {
  label?: string;
  value: string;
}

export interface DeviceInterfaceItem {
  name: string;
  ip?: string;
  vlan?: number | string;
  color?: string;
}

export interface DeviceCardProps {
  name: string;
  subtitle?: string;
  role?: 'server' | 'switch' | 'router' | 'firewall' | 'storage' | 'cloud' | 'host' | string;
  ip?: string;
  status?: DeviceStatus;
  specs?: readonly DeviceSpecItem[];
  services?: readonly string[];
  interfaces?: readonly DeviceInterfaceItem[];
  className?: string;
}

const ROLE_ICON: Record<string, LucideIcon> = {
  server: Server,
  switch: Network,
  router: Router,
  firewall: Shield,
  storage: HardDrive,
  cloud: Cloud,
  host: Laptop,
};

const STATUS_COLOR: Record<DeviceStatus, string> = {
  up: '#4cbc64',
  degraded: '#f2af54',
  down: '#fc7145',
  planned: '#71717a',
  unknown: '#71717a',
};

export function DeviceCard({
  name,
  subtitle,
  role = 'server',
  ip,
  status = 'up',
  specs,
  services,
  interfaces,
  className,
}: DeviceCardProps) {
  const Icon = ROLE_ICON[role] ?? Cpu;
  const specSummary =
    specs && specs.length > 0 ? specs.map((s) => s.value).join(' · ') : undefined;
  const secondaryLine = [subtitle, specSummary].filter(Boolean).join(' · ');
  const tokens = services && services.length > 0 ? services : undefined;

  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card p-5 text-foreground font-sans',
        className,
      )}
    >
      {/* Row 1: Primary identifier, status dot, and IP (max 3 scan points) */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon
            className="size-4 text-muted-foreground shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-foreground truncate">
            {name}
          </span>
        </div>

        <div className="inline-flex items-center gap-2 shrink-0">
          <span
            className="size-2 rounded-full shrink-0"
            style={{ backgroundColor: STATUS_COLOR[status] }}
            title={status}
          />
          {ip && (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {ip}
            </span>
          )}
        </div>
      </div>

      {/* Row 2: Quiet prose summary without "Key:" label clutter */}
      {secondaryLine && (
        <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
          {secondaryLine}
        </p>
      )}

      {/* Optional workload pills (proximity spacing, zero inner section boxes) */}
      {tokens && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {tokens.map((item) => (
            <span
              key={item}
              className="inline-flex items-center rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground"
            >
              {item}
            </span>
          ))}
        </div>
      )}

      {/* Optional interface rows (clean tabular alignment, no heavy headers) */}
      {interfaces && interfaces.length > 0 && (
        <div className="mt-4 pt-3 border-t border-border flex flex-col gap-1.5">
          {interfaces.map((itf) => (
            <div
              key={itf.name}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <div className="inline-flex items-center gap-2 min-w-0">
                <span
                  className="size-2 rounded-full shrink-0"
                  style={{ backgroundColor: itf.color ?? '#58a9e9' }}
                  aria-hidden="true"
                />
                <span className="font-mono text-foreground">{itf.name}</span>
              </div>
              <span className="font-mono text-muted-foreground tabular-nums">
                {[itf.vlan !== undefined ? `VLAN ${itf.vlan}` : undefined, itf.ip]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
