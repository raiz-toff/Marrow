'use client';

import React, { useMemo, useState } from 'react';
import { cn } from '../lib/utils.js';

export interface SubnetSliceSpec {
  /** Subnet CIDR (`"10.10.0.0/22"`, `"10.10.4.0/24"`). */
  cidr: string;
  /** Broadcast domain / purpose (`"Compute & K8s"`, `"ZFS Storage"`, `"Free"`). */
  name: string;
  /** Optional VLAN ID. */
  vlan?: number | string;
  /** Proportional weight (auto-derived from `/prefix` relative to `supernet` when omitted). */
  weight?: number;
  /** OKLCH signal hex (`#58a9e9`, `#19A9B8`, `#4cbc64`, `#f2af54`, `#737373`). */
  color?: string;
  /** Mark slice as unallocated free address space. @default false */
  free?: boolean;
}

export interface SubnetBarProps extends React.ComponentProps<'div'> {
  /** Parent supernet CIDR block (`"10.10.0.0/21"`). @default "10.10.0.0/21" */
  supernet?: string;
  /** Optional VRF or site title (`"VRF-PROD · HQ Supernet"`). */
  title?: string;
  /** Partitioned child CIDR blocks. */
  subnets: readonly SubnetSliceSpec[];
}

function parsePrefixLen(cidr: string): number | null {
  const m = /\/(\d{1,3})$/.exec(cidr.trim());
  if (!m) return null;
  const n = Number.parseInt(m[1]!, 10);
  return Number.isFinite(n) ? n : null;
}

function usableHostsForPrefix(prefix: number | null): string | null {
  if (prefix === null || prefix < 8 || prefix > 32) return null;
  if (prefix === 32) return '1 host';
  if (prefix === 31) return '2 PtP';
  const count = Math.pow(2, 32 - prefix) - 2;
  return `${count.toLocaleString('en-US')} hosts`;
}

const SLICE_PALETTE = ['#58a9e9', '#19A9B8', '#4cbc64', '#f2af54', '#fc7145'];

/**
 * Proportional CIDR Address Map `<SubnetBar />` — single-frame hairline partition
 * map showing how an IPv4/IPv6 supernet (`10.10.0.0/21`) divides across child
 * `/22`, `/23`, `/24`, and `/25` VLAN subnets and unallocated space.
 */
export function SubnetBar({
  supernet = '10.10.0.0/21',
  title,
  subnets,
  className,
  ...divProps
}: SubnetBarProps) {
  const superPrefix = parsePrefixLen(supernet) ?? 21;

  const computed = useMemo(() => {
    const items = subnets.map((s, idx) => {
      const p = parsePrefixLen(s.cidr);
      const autoWeight =
        s.weight ??
        (p !== null && p >= superPrefix
          ? Math.max(1, Math.pow(2, 32 - Math.min(30, p)))
          : 1);
      const color = s.free
        ? '#737373'
        : (s.color ?? SLICE_PALETTE[idx % SLICE_PALETTE.length]!);
      return {
        ...s,
        prefix: p,
        hosts: usableHostsForPrefix(p),
        resolvedWeight: autoWeight,
        resolvedColor: color,
      };
    });
    const totalWeight = items.reduce((acc, i) => acc + i.resolvedWeight, 0) || 1;
    return items.map((i) => ({
      ...i,
      pct: Math.round((i.resolvedWeight / totalWeight) * 1000) / 10,
    }));
  }, [subnets, superPrefix]);

  const [focusedIdx, setFocusedIdx] = useState<number>(0);
  const active = computed[focusedIdx] ?? computed[0];

  return (
    <div
      {...divProps}
      className={cn(
        'flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card font-sans text-card-foreground select-none',
        className,
      )}
    >
      {/* Top Hairline Header: Supernet CIDR + Total Addressable Hosts */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {supernet}
          </span>
          {title && <span className="text-muted-foreground">{title}</span>}
        </div>
        <span className="font-mono tabular-nums text-muted-foreground">
          {usableHostsForPrefix(superPrefix) ?? `${computed.length} blocks`}
        </span>
      </div>

      {/* Proportional Segmented CIDR Track (1px Hairline Dividers, Zero Nested Border Box) */}
      <div
        role="group"
        aria-label={`${supernet} proportional subnet partition bar`}
        className="flex h-11 w-full gap-px bg-border"
      >
        {computed.map((slice, idx) => {
          const isSelected = focusedIdx === idx;
          return (
            <button
              key={`${slice.cidr}-${idx}`}
              type="button"
              style={{ flexGrow: slice.resolvedWeight, flexBasis: 0 }}
              onMouseEnter={() => setFocusedIdx(idx)}
              onFocus={() => setFocusedIdx(idx)}
              onClick={() => setFocusedIdx(idx)}
              aria-pressed={isSelected}
              aria-label={`${slice.cidr} ${slice.name} (${slice.pct}%)`}
              className={cn(
                'relative flex min-w-9 flex-col justify-between px-2.5 py-1.5 text-left transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                slice.free ? 'bg-muted/40' : 'bg-card',
                isSelected && 'bg-muted/80',
              )}
            >
              <span className="truncate font-mono text-xs font-semibold tabular-nums text-foreground">
                {slice.prefix !== null ? `/${slice.prefix}` : slice.cidr}
              </span>
              <span
                className="h-1 w-full rounded-full"
                style={{
                  backgroundColor: slice.resolvedColor,
                  opacity: slice.free ? 0.35 : 0.95,
                }}
              />
            </button>
          );
        })}
      </div>

      {/* Bottom 1px Hairline Subnet Readout (Zero Inner Rounded Box) */}
      {active && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-1.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: active.resolvedColor }}
            />
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {active.cidr}
            </span>
            <span className="truncate font-medium text-foreground">
              {active.name}
            </span>
            {active.vlan !== undefined && (
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                · VLAN {active.vlan}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5 font-mono text-xs tabular-nums text-muted-foreground">
            {active.hosts && <span>{active.hosts}</span>}
            <span>{active.pct}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
