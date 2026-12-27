'use client';

import React from 'react';
import { cn, type DeviceStatus, type LinkMode } from '../lib/utils.js';

export interface CableBadgeProps {
  mode?: LinkMode;
  speed?: string;
  status?: DeviceStatus;
  animated?: boolean;
  label?: string;
  /** 'badge' (standalone pill), 'wire' (stretched cable line with center chip), or 'pill' (compact) */
  variant?: 'badge' | 'wire' | 'pill';
  className?: string;
}

export const MODE_LABEL: Record<LinkMode, string> = {
  trunk: 'Trunk (802.1Q)',
  access: 'Access Port',
  routed: 'Routed L3',
  tunnel: 'Overlay Tunnel',
  peering: 'eBGP Peering',
  stack: 'StackWise Backplane',
};

export const CABLE_STATUS_COLOR: Record<DeviceStatus, string> = {
  up: 'bg-emerald-500 border-emerald-500 text-emerald-500',
  degraded: 'bg-amber-500 border-amber-500 text-amber-500',
  down: 'bg-rose-500 border-rose-500 text-rose-500',
  planned: 'bg-sky-500 border-sky-500 text-sky-500',
  unknown: 'bg-zinc-500 border-zinc-500 text-zinc-500',
};

const CABLE_STATUS_HEX: Record<DeviceStatus, string> = {
  up: '#4cbc64',
  degraded: '#f2af54',
  down: '#fc7145',
  planned: '#58a9e9',
  unknown: '#71717a',
};

export function CableBadge({
  mode = 'trunk',
  speed = '10G',
  status = 'up',
  animated = false,
  label,
  variant = 'badge',
  className,
}: CableBadgeProps) {
  // Wire mode: stretches horizontally between devices with extending lines and a center speed pill
  if (variant === 'wire') {
    return (
      <div className={cn('relative flex items-center justify-center w-full my-0.5', className)}>
        {/* Full-width cable wire */}
        <div
          className={cn(
            'w-full transition-all',
            mode === 'trunk' && 'border-y border-emerald-500 h-2 bg-emerald-500/10',
            mode === 'tunnel' && 'border-b-2 border-dashed border-sky-500 h-0',
            mode === 'peering' && 'border-b-2 border-dotted border-purple-500 h-0',
            mode === 'stack' && 'h-1.5 rounded-full bg-indigo-500',
            mode !== 'trunk' &&
              mode !== 'tunnel' &&
              mode !== 'peering' &&
              mode !== 'stack' &&
              cn('h-1 rounded-full', CABLE_STATUS_COLOR[status]?.split(' ')[0]),
          )}
        />

        {/* Center badge chip */}
        <div className="absolute flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-border bg-background shadow-xs text-xs font-mono font-semibold tabular-nums tracking-tight">
          {animated && (
            <span
              className={cn(
                'size-1.5 rounded-full animate-ping',
                status === 'up' ? 'bg-emerald-400' : 'bg-amber-400',
              )}
              style={{ backgroundColor: CABLE_STATUS_HEX[status] }}
            />
          )}
          <span className="text-foreground">{label || speed}</span>
          {mode === 'trunk' && (
            <span className="text-xs font-sans font-medium text-muted-foreground">
              Trunk
            </span>
          )}
          {mode === 'tunnel' && (
            <span className="text-xs font-sans font-medium text-sky-500">
              Tunnel
            </span>
          )}
        </div>
      </div>
    );
  }

  // Pill mode: ultra-compact cable connection for inline text
  if (variant === 'pill') {
    return (
      <span className={cn('relative inline-flex items-center justify-center px-1 shrink-0', className)}>
        <span
          className={cn(
            'w-8 transition-all',
            mode === 'trunk' && 'border-y border-emerald-500 h-1.5 bg-transparent',
            mode === 'tunnel' && 'border-b-2 border-dashed border-sky-500 h-0',
            mode === 'peering' && 'border-b-2 border-dotted border-purple-500 h-0',
            mode !== 'trunk' &&
              mode !== 'tunnel' &&
              mode !== 'peering' &&
              cn('h-0.5 rounded-full', CABLE_STATUS_COLOR[status]?.split(' ')[0]),
          )}
        />
        {speed && (
          <span className="absolute -top-4 text-xs font-mono font-medium tabular-nums tracking-tight text-muted-foreground">
            {speed}
          </span>
        )}
        {animated && (
          <span className="absolute size-1.5 rounded-full bg-emerald-400 animate-ping" />
        )}
      </span>
    );
  }

  // Default: standalone badge
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border border-border bg-card text-xs shadow-xs font-sans select-none',
        className,
      )}
    >
      {/* Cable line preview */}
      <div className="relative flex items-center w-6 h-2 shrink-0">
        <span
          className={cn(
            'w-full h-0.5 rounded-full',
            mode === 'trunk' && 'border-y border-emerald-500 h-1.5 bg-transparent',
            mode === 'tunnel' && 'border-b border-dashed border-sky-500 h-0',
            mode === 'peering' && 'border-b border-dotted border-purple-500 h-0',
            mode !== 'trunk' &&
              mode !== 'tunnel' &&
              mode !== 'peering' &&
              cn('h-0.5 rounded-full', CABLE_STATUS_COLOR[status]?.split(' ')[0]),
          )}
        />
        {animated && (
          <span className="absolute inset-0 animate-ping opacity-75 rounded-full bg-emerald-400" />
        )}
      </div>

      <span className="font-medium text-foreground">
        {label || MODE_LABEL[mode] || mode}
      </span>

      {speed && (
        <span className="font-mono text-xs tabular-nums px-1.5 py-0.5 rounded-md bg-primary/10 text-primary font-semibold">
          {speed}
        </span>
      )}
    </div>
  );
}
