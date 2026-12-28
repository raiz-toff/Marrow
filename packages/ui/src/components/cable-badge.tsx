'use client';

import React from 'react';
import { LightningIcon } from '@phosphor-icons/react';
import { cn, type DeviceStatus } from '../lib/utils.js';

export type CableMedia =
  | 'cat6'
  | 'cat6a'
  | 'cat8'
  | 'console-rollover'
  | 'usb-c-oob'
  | 'mmf-om4'
  | 'smf-os2'
  | 'pon-apc'
  | 'mpo-12'
  | 'mpo-24'
  | 'dac-twinax'
  | 'aoc'
  | 'serial-rs232'
  | 'power-iec'
  | 'coax-rf'
  | 'wireless'
  | 'virtual';

export type CableMediaType =
  | CableMedia
  | 'dac'
  | 'os2'
  | 'om4'
  | 'om5'
  | 'pon'
  | 'console'
  | 'power';

export interface CableMediaCatalogEntry {
  label: string;
  shortLabel: string;
  jacketHex: string;
  dashed?: boolean;
}

export const CABLE_MEDIA_CATALOG: Record<CableMedia, CableMediaCatalogEntry> = {
  cat6: { label: 'Cat6 UTP', shortLabel: 'Cat6', jacketHex: '#58a9e9' },
  cat6a: { label: 'Cat6A S/FTP', shortLabel: 'Cat6A', jacketHex: '#58a9e9' },
  cat8: { label: 'Cat8 40G', shortLabel: 'Cat8', jacketHex: '#58a9e9' },
  'console-rollover': {
    label: 'Rollover Console',
    shortLabel: 'Rollover',
    jacketHex: '#19A9B8',
    dashed: true,
  },
  'usb-c-oob': { label: 'USB-C OOB', shortLabel: 'USB-C', jacketHex: '#19A9B8' },
  'mmf-om4': { label: 'OM4 Multimode', shortLabel: 'OM4 MMF', jacketHex: '#19A9B8' },
  'smf-os2': { label: 'OS2 Single-Mode', shortLabel: 'OS2 SMF', jacketHex: '#f2af54' },
  'pon-apc': { label: 'SC/APC PON', shortLabel: 'SC/APC', jacketHex: '#4cbc64' },
  'mpo-12': { label: 'MTP/MPO-12', shortLabel: 'MPO-12', jacketHex: '#19A9B8' },
  'mpo-24': { label: 'MTP/MPO-24', shortLabel: 'MPO-24', jacketHex: '#4cbc64' },
  'dac-twinax': { label: 'Twinax DAC', shortLabel: 'DAC', jacketHex: '#737373' },
  aoc: { label: 'Active Optical AOC', shortLabel: 'AOC', jacketHex: '#19A9B8' },
  'serial-rs232': { label: 'RS-232 DB9', shortLabel: 'RS-232', jacketHex: '#737373' },
  'power-iec': { label: 'IEC AC Power', shortLabel: 'AC Whip', jacketHex: '#f2af54' },
  'coax-rf': { label: 'RP-SMA Coax', shortLabel: 'RF Coax', jacketHex: '#4cbc64' },
  wireless: {
    label: 'Wi-Fi / RF Link',
    shortLabel: 'RF',
    jacketHex: '#19A9B8',
    dashed: true,
  },
  virtual: {
    label: 'Virtual Tunnel',
    shortLabel: 'Virtual',
    jacketHex: '#737373',
    dashed: true,
  },
};

const MEDIA_ALIASES: Record<string, CableMedia> = {
  dac: 'dac-twinax',
  'dac-passive': 'dac-twinax',
  'dac-active': 'dac-twinax',
  os2: 'smf-os2',
  smf: 'smf-os2',
  om3: 'mmf-om4',
  'mmf-om3': 'mmf-om4',
  om4: 'mmf-om4',
  om5: 'mpo-24',
  pon: 'pon-apc',
  gpon: 'pon-apc',
  'xgs-pon': 'pon-apc',
  console: 'console-rollover',
  power: 'power-iec',
  'c13-c14': 'power-iec',
  serial: 'serial-rs232',
  coax: 'coax-rf',
  coaxial: 'coax-rf',
};

export function normalizeCableMedia(input?: string): CableMedia {
  if (!input) return 'cat6a';
  const key = input.trim().toLowerCase();
  if (key in CABLE_MEDIA_CATALOG) return key as CableMedia;
  return MEDIA_ALIASES[key] ?? 'cat6a';
}

export function formatPoeTier(
  poe?: boolean | 'af' | 'at' | 'bt',
): string | undefined {
  if (!poe) return undefined;
  if (poe === 'bt') return 'PoE++';
  if (poe === 'at') return 'PoE+';
  return 'PoE';
}

export interface CableBadgeProps extends React.ComponentProps<'span'> {
  /** Physical cable media class (`"cat6a"`, `"dac"`, `"os2"`, `"om4"`, `"pon"`, `"power"`). @default "cat6a" */
  media?: CableMediaType;
  /** Line rate or gauge (`"2.5G"`, `"10G"`, `"25G"`, `"100G"`, `"14AWG"`). */
  speed?: string;
  /** Physical cord length (`"0.5m"`, `"3m"`, `"15m"`). */
  length?: string;
  /** Connector / boot termination (`"RJ45"`, `"LC-UPC"`, `"SC-APC"`, `"SFP28"`, `"C14→C13"`). */
  connector?: string;
  /** PoE delivery tier (`"af"`, `"at"`, `"bt"`). */
  poe?: boolean | 'af' | 'at' | 'bt';
  /** Render dual-rail 802.1Q trunk jacket glyph. @default false */
  trunk?: boolean;
  /** Operational cable status. @default "up" */
  status?: DeviceStatus;
}

/** Standalone 24×10 inline cable stroke swatch SVG. */
export function CableSwatchSvg({
  strokeColor,
  trunk = false,
  dashed = false,
}: {
  strokeColor: string;
  trunk?: boolean;
  dashed?: boolean;
}) {
  return (
    <svg
      width="24"
      height="10"
      viewBox="0 0 24 10"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect x="0.5" y="2.5" width="3.5" height="5" rx="1" fill={strokeColor} />
      <rect x="20" y="2.5" width="3.5" height="5" rx="1" fill={strokeColor} />
      {trunk ? (
        <>
          <line
            x1="4"
            y1="3.4"
            x2="20"
            y2="3.4"
            stroke={strokeColor}
            strokeWidth="1.4"
          />
          <line
            x1="4"
            y1="6.6"
            x2="20"
            y2="6.6"
            stroke={strokeColor}
            strokeWidth="1.4"
          />
        </>
      ) : (
        <line
          x1="4"
          y1="5"
          x2="20"
          y2="5"
          stroke={strokeColor}
          strokeWidth="2.1"
          strokeDasharray={dashed ? '3 2' : undefined}
        />
      )}
    </svg>
  );
}

/**
 * Physical L1 `<CableBadge />` — inline vector cable jacket specimen + TIA-598-C
 * media collar, speed, connector polish, length, and PoE++ indicator.
 */
export function CableBadge({
  media = 'cat6a',
  speed,
  length,
  connector,
  poe,
  trunk = false,
  status = 'up',
  className,
  ...spanProps
}: CableBadgeProps) {
  const canonical = normalizeCableMedia(media);
  const meta = CABLE_MEDIA_CATALOG[canonical];
  const strokeColor =
    status === 'down'
      ? '#fc7145'
      : media === 'om5'
        ? '#4cbc64'
        : meta.jacketHex;
  const displayLabel = media === 'om5' ? 'OM5 SWDM' : meta.shortLabel;
  const poeText = formatPoeTier(poe);

  return (
    <span
      {...spanProps}
      data-cable-badge=""
      data-cable-media={canonical}
      className={cn(
        'inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-2.5 py-1 font-mono text-xs tabular-nums text-foreground select-none',
        className,
      )}
    >
      <CableSwatchSvg
        strokeColor={strokeColor}
        trunk={trunk}
        dashed={meta.dashed}
      />

      <span className="font-semibold">{displayLabel}</span>
      {speed && <span className="text-muted-foreground">{speed}</span>}
      {connector && (
        <span className="rounded-lg bg-muted px-1.5 py-0.5 text-xs text-foreground">
          {connector}
        </span>
      )}
      {poeText && (
        <span className="inline-flex items-center gap-0.5 text-[#b45309] dark:text-[#f2af54]">
          <LightningIcon weight="fill" className="size-3" />
          {poeText}
        </span>
      )}
      {length && <span className="text-muted-foreground">{length}</span>}
    </span>
  );
}
