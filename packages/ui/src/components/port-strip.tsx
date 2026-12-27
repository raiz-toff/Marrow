'use client';

import React, { useState } from 'react';
import { LightningIcon } from '@phosphor-icons/react';
import { cn, type LinkMode } from '../lib/utils.js';

export interface SwitchPortItem {
  port: string | number;
  peer?: string;
  vlan?: number | string;
  mode?: LinkMode;
  speed?: string;
  color?: string;
  poe?: boolean | 'af' | 'at' | 'bt';
  active?: boolean;
}

export interface PortStripProps {
  name: string;
  model?: string;
  ports: readonly SwitchPortItem[];
  className?: string;
}

function formatPoe(poe: SwitchPortItem['poe']): string | undefined {
  if (!poe) return undefined;
  if (poe === 'bt') return 'PoE++';
  if (poe === 'at') return 'PoE+';
  return 'PoE';
}

export function PortStrip({
  name,
  model,
  ports,
  className,
}: PortStripProps) {
  const firstActive = ports.findIndex(
    (p) => p.active !== false && Boolean(p.peer || p.vlan || p.mode),
  );
  const [selectedIdx, setSelectedIdx] = useState<number>(
    firstActive >= 0 ? firstActive : 0,
  );
  const focused = ports[selectedIdx];
  const focusedActive =
    focused !== undefined &&
    focused.active !== false &&
    Boolean(focused.peer || focused.vlan || focused.mode);
  const focusedDot =
    focused?.color ?? (focused?.mode === 'trunk' ? '#f2af54' : '#4cbc64');

  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-card p-5 text-foreground font-sans',
        className,
      )}
    >
      {/* Header: Title + Model */}
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <span className="text-sm font-semibold text-foreground">{name}</span>
        {model && (
          <span className="font-mono text-xs text-muted-foreground">
            {model}
          </span>
        )}
      </div>

      {/* Geometric Port Cells: Port ID + single pre-attentive status dot */}
      <div className="flex flex-wrap gap-1.5" role="list">
        {ports.map((p, idx) => {
          const connected =
            p.active !== false && Boolean(p.peer || p.vlan || p.mode);
          const isCurrent = idx === selectedIdx;
          const dotColor =
            p.color ?? (p.mode === 'trunk' ? '#f2af54' : '#4cbc64');

          return (
            <button
              key={`${p.port}-${idx}`}
              type="button"
              role="listitem"
              onMouseEnter={() => setSelectedIdx(idx)}
              onFocus={() => setSelectedIdx(idx)}
              onClick={() => setSelectedIdx(idx)}
              aria-pressed={isCurrent}
              className={cn(
                'flex flex-col items-center justify-between gap-2 min-w-12 min-h-11 rounded-xl border px-2.5 py-2 transition-colors cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2',
                connected
                  ? 'bg-background text-foreground border-border hover:bg-muted/60'
                  : 'bg-transparent text-muted-foreground/50 border-border/60 hover:border-border',
                isCurrent && 'border-foreground/45 bg-muted/40',
              )}
            >
              <span className="font-mono text-xs font-medium tabular-nums leading-none">
                {p.port}
              </span>

              <span className="inline-flex items-center gap-1 h-3">
                {connected ? (
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: dotColor }}
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className="size-2 rounded-full border border-muted-foreground/40"
                    aria-hidden="true"
                  />
                )}
                {p.poe && (
                  <LightningIcon
                    className="size-3 text-muted-foreground"
                    aria-label="PoE"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Progressive Disclosure: 1-line detail footer for the hovered/selected port */}
      {focused && (
        <div className="mt-4 flex items-center justify-between gap-4 text-xs">
          <div className="inline-flex items-center gap-2 min-w-0">
            {focusedActive ? (
              <span
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: focusedDot }}
                aria-hidden="true"
              />
            ) : (
              <span
                className="size-2 rounded-full border border-muted-foreground/40 shrink-0"
                aria-hidden="true"
              />
            )}
            <span className="font-mono font-medium text-foreground tabular-nums">
              Port {focused.port}
            </span>
            <span className="text-muted-foreground truncate">
              {focused.peer ?? 'Unconnected'}
            </span>
          </div>

          <span className="font-mono text-xs text-muted-foreground tabular-nums shrink-0">
            {[
              focused.mode === 'trunk'
                ? 'Trunk'
                : focused.vlan !== undefined
                  ? `VLAN ${focused.vlan}`
                  : undefined,
              focused.speed,
              formatPoe(focused.poe),
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
      )}
    </div>
  );
}
