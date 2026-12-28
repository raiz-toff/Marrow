'use client';

import React from 'react';
import { LightningIcon } from '@phosphor-icons/react';
import { cn, type DeviceStatus } from '../lib/utils.js';
import { SIGNAL_HEX } from './hardware-defs.js';

export interface InterfaceTagProps extends React.ComponentProps<'span'> {
  /** Optional parent device hostname (`"fw-01"`, `"core-sw"`). */
  device?: string;
  /** OS / NOS interface identifier (`"Gi1/0/23"`, `"et-0/0/1.20"`, `"wg0"`). */
  name: string;
  /** Optional IPv4/IPv6 CIDR address (`"10.10.20.1/24"`). */
  ip?: string;
  /** Optional line rate (`"10G"`, `"25G"`). */
  speed?: string;
  /** PoE tier (`"af"`, `"at"`, `"bt"`). */
  poe?: 'af' | 'at' | 'bt';
  /** Virtual / logical tunnel interface (renders dashed outline). @default false */
  virtual?: boolean;
  /** Operational link status. @default "up" */
  status?: DeviceStatus;
}

/**
 * Monospace Network `<InterfaceTag />` — compact `rounded-lg` tabular token for
 * device:interface pairs (`fw-01:ix0.20`), sub-interfaces, virtual tunnels (`wg0`),
 * and IPv4/IPv6 interface bindings.
 */
export function InterfaceTag({
  device,
  name,
  ip,
  speed,
  poe,
  virtual = false,
  status = 'up',
  className,
  ...spanProps
}: InterfaceTagProps) {
  return (
    <span
      {...spanProps}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border bg-card px-2 py-0.5 font-mono text-xs tabular-nums text-foreground select-none',
        virtual ? 'border-dashed border-border' : 'border-solid border-border',
        className,
      )}
    >
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: SIGNAL_HEX[status] }}
      />
      <span>
        {device && <span className="text-muted-foreground">{device}:</span>}
        <span className="font-semibold">{name}</span>
      </span>
      {ip && (
        <span className="rounded-lg bg-muted px-1.5 py-0.2 text-muted-foreground">
          {ip}
        </span>
      )}
      {speed && <span className="text-muted-foreground">{speed}</span>}
      {poe && (
        <span className="inline-flex items-center text-[#b45309] dark:text-[#f2af54]">
          <LightningIcon weight="fill" className="size-3" />
        </span>
      )}
    </span>
  );
}
