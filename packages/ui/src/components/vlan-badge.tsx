'use client';

import React from 'react';
import { cn } from '../lib/utils.js';

export interface NetworkEntry {
  id?: string;
  vlan?: number | string;
  name: string;
  cidr?: string;
  color?: string;
}

export interface VlanBadgeProps extends NetworkEntry {
  className?: string;
}

export interface NetworkTableProps {
  title?: string;
  networks: readonly NetworkEntry[];
  className?: string;
}

const DEFAULT_DOT = '#58a9e9';

export function VlanBadge({
  vlan,
  name,
  cidr,
  color = DEFAULT_DOT,
  className,
}: VlanBadgeProps) {
  const metric = cidr ?? (vlan !== undefined ? `VLAN ${vlan}` : undefined);

  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-2 rounded-2xl border border-border bg-card px-2.5 text-xs font-sans select-none',
        className,
      )}
    >
      <span
        className="size-2 rounded-full shrink-0"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span className="font-medium text-foreground">{name}</span>
      {metric && (
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {metric}
        </span>
      )}
    </span>
  );
}

export function NetworkTable({
  title,
  networks,
  className,
}: NetworkTableProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-card text-foreground font-sans divide-y divide-border overflow-hidden',
        className,
      )}
    >
      {title && (
        <div className="px-4 py-2.5 text-xs font-medium text-muted-foreground">
          {title}
        </div>
      )}
      {networks.map((net, idx) => (
        <div
          key={net.id ?? `${net.vlan ?? ''}-${net.name}-${idx}`}
          className="flex items-center justify-between gap-6 px-4 py-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="size-2 rounded-full shrink-0"
              style={{ backgroundColor: net.color || DEFAULT_DOT }}
              aria-hidden="true"
            />
            <span className="text-sm font-medium text-foreground truncate">
              {net.name}
            </span>
          </div>
          <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
            {[
              net.vlan !== undefined ? `VLAN ${net.vlan}` : undefined,
              net.cidr,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
      ))}
    </div>
  );
}
