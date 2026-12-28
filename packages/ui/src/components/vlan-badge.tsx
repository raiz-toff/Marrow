'use client';

import React from 'react';
import { cn } from '../lib/utils.js';

export interface VlanBadgeProps extends React.ComponentProps<'span'> {
  /** IEEE 802.1Q VLAN ID (`1..4094`). */
  vlan: number | string;
  /** Broadcast domain name (`"Mgmt"`, `"Storage"`, `"Cameras"`). */
  name?: string;
  /** Optional IPv4/IPv6 CIDR (`"10.10.20.0/24"`). */
  cidr?: string;
  /** Pre-attentive OKLCH signal dot hex. @default "#58a9e9" */
  color?: string;
  /** Native / Untagged PVID flag. @default false */
  native?: boolean;
}

/**
 * Single IEEE 802.1Q `<VlanBadge />` — neutral `rounded-lg` chip with a `6px`
 * OKLCH signal dot, tabular VLAN ID, optional broadcast domain name, and CIDR.
 */
export function VlanBadge({
  vlan,
  name,
  cidr,
  color = '#58a9e9',
  native = false,
  className,
  ...spanProps
}: VlanBadgeProps) {
  return (
    <span
      {...spanProps}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-2xl border border-border bg-card px-2.5 py-1 text-xs font-sans text-card-foreground select-none',
        className,
      )}
    >
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="font-mono font-semibold tabular-nums text-foreground">
        VLAN {vlan}
      </span>
      {native && (
        <span className="font-mono text-xs text-muted-foreground">PVID</span>
      )}
      {name && <span className="font-medium text-foreground">{name}</span>}
      {cidr && (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {cidr}
        </span>
      )}
    </span>
  );
}

export interface VlanTrunkTag {
  vlan: number | string;
  name?: string;
  color?: string;
}

export interface VlanTrunkBarProps extends React.ComponentProps<'div'> {
  /** Trunk interface designation (`"po1 · 802.1Q"`, `"core-sw:S1 → fw-01:ix0"`). */
  interfaceName?: string;
  /** Native / Untagged PVID VLAN (`{ vlan: 1, name: "Untagged", color: "#737373" }`). */
  nativeVlan?: VlanTrunkTag;
  /** Allowed tagged 802.1Q VLAN list. */
  taggedVlans: readonly VlanTrunkTag[];
  /** Optional outer IEEE 802.1ad QinQ S-VLAN service provider wrapper tag (`2100`). */
  sVlan?: string | number;
}

/**
 * `IEEE 802.1Q` & `802.1ad QinQ` `<VlanTrunkBar />` — single-surface `1px`-hairline
 * architectural trunk bar separating Trunk Interface, Native/Untagged (`PVID`), and
 * Allowed Tagged VLANs with zero nested boxes-in-boxes.
 */
export function VlanTrunkBar({
  interfaceName,
  nativeVlan,
  taggedVlans,
  sVlan,
  className,
  ...divProps
}: VlanTrunkBarProps) {
  return (
    <div
      {...divProps}
      className={cn(
        'inline-flex max-w-full flex-wrap items-center overflow-hidden rounded-2xl border border-border bg-card font-sans text-xs text-card-foreground select-none',
        sVlan !== undefined && 'border-dashed',
        className,
      )}
    >
      {(interfaceName || sVlan !== undefined) && (
        <div className="flex items-center gap-2 border-r border-border px-3 py-2 font-mono tabular-nums">
          {interfaceName && (
            <span className="whitespace-nowrap font-semibold text-foreground">
              {interfaceName}
            </span>
          )}
          {sVlan !== undefined && (
            <span className="whitespace-nowrap text-muted-foreground">
              S-VLAN {sVlan}
            </span>
          )}
        </div>
      )}

      {nativeVlan && (
        <div className="flex items-center gap-1.5 border-r border-border px-3 py-2 font-mono tabular-nums">
          <span
            className="size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: nativeVlan.color ?? '#737373' }}
          />
          <span className="text-muted-foreground">PVID</span>
          <span className="font-semibold text-foreground">
            {nativeVlan.vlan}
          </span>
          {nativeVlan.name && (
            <span className="font-sans text-muted-foreground">
              {nativeVlan.name}
            </span>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5">
        {taggedVlans.map((t) => (
          <span
            key={String(t.vlan)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-muted/80 px-2 py-0.5 font-mono text-xs tabular-nums text-foreground"
          >
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: t.color ?? '#58a9e9' }}
            />
            <span className="font-semibold">{t.vlan}</span>
            {t.name && (
              <span className="font-sans text-muted-foreground">{t.name}</span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
