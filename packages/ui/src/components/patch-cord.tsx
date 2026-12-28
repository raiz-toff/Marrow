'use client';

import React, { useId } from 'react';
import { cn, type DeviceStatus } from '../lib/utils.js';
import {
  HW_STROKE,
  HardwareCadDefs,
  SIGNAL_HEX,
  sanitizeSvgId,
  type PortAnchor,
} from './hardware-defs.js';
import {
  CABLE_MEDIA_CATALOG,
  formatPoeTier,
  normalizeCableMedia,
  type CableMedia,
} from './cable-badge.js';

export type PatchConnectorType =
  | 'rj45'
  | 'lc-duplex'
  | 'sc-apc'
  | 'mpo'
  | 'sfp-dac'
  | 'qsfp-dac'
  | 'db9'
  | 'usb-c'
  | 'iec-c14'
  | 'iec-c13'
  | 'coax-sma';

export type FiberPolarity = 'A-B' | 'A-A' | 'type-a' | 'type-b' | 'type-c';

export interface PatchCordRouteGeometry {
  d: string;
  midX: number;
  midY: number;
}

/**
 * Compute a deterministic gravity-sag catenary cubic Bezier SVG path between two
 * `PortAnchor` `(x, y)` bore coordinates (e.g. `<PatchPanel />` slot -> `<SwitchUnit />` port).
 */
export function resolvePatchCordPath(
  from: Pick<PortAnchor, 'x' | 'y'>,
  to: Pick<PortAnchor, 'x' | 'y'>,
  sag = 28,
): PatchCordRouteGeometry {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const span = Math.hypot(dx, dy);
  const drop = Math.max(12, Math.min(96, sag + span * 0.08));
  const c1x = from.x + dx * 0.22;
  const c1y = Math.max(from.y, to.y) + drop * 0.65;
  const c2x = from.x + dx * 0.78;
  const c2y = Math.max(from.y, to.y) + drop * 0.65;

  const d = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
  // Evaluate cubic Bezier at t = 0.5
  const midX =
    0.125 * from.x + 0.375 * c1x + 0.375 * c2x + 0.125 * to.x;
  const midY =
    0.125 * from.y + 0.375 * c1y + 0.375 * c2y + 0.125 * to.y;

  return { d, midX, midY };
}

function defaultConnectorsForMedia(
  media: CableMedia,
): readonly [PatchConnectorType, PatchConnectorType] {
  switch (media) {
    case 'cat6':
    case 'cat6a':
    case 'cat8':
      return ['rj45', 'rj45'];
    case 'console-rollover':
      return ['rj45', 'db9'];
    case 'usb-c-oob':
      return ['usb-c', 'usb-c'];
    case 'mmf-om4':
    case 'smf-os2':
      return ['lc-duplex', 'lc-duplex'];
    case 'pon-apc':
      return ['sc-apc', 'sc-apc'];
    case 'mpo-12':
    case 'mpo-24':
      return ['mpo', 'mpo'];
    case 'dac-twinax':
      return ['sfp-dac', 'sfp-dac'];
    case 'aoc':
      return ['qsfp-dac', 'qsfp-dac'];
    case 'serial-rs232':
      return ['db9', 'db9'];
    case 'power-iec':
      return ['iec-c14', 'iec-c13'];
    case 'coax-rf':
    case 'wireless':
    case 'virtual':
      return ['coax-sma', 'coax-sma'];
  }
}

interface PlugSvgProps {
  uid: string;
  type: PatchConnectorType;
  side: 'left' | 'right';
  bootColor: string;
  shielded?: boolean;
}

/**
 * Precision top-down industrial CAD connector termination (`56u` wide centered at `y=26`).
 * Left plug points outward-left (`x: 6..62`, cord exits at `x=62`);
 * Right plug is mirrored (`transform="translate(W, 0) scale(-1, 1)"`).
 */
function TerminatedPlugSvg({
  uid,
  type,
  bootColor,
  shielded,
}: Omit<PlugSvgProps, 'side'>) {
  switch (type) {
    case 'rj45':
      return (
        <g data-plug-type="rj45">
          {/* Clear polycarbonate 8P8C nose + 8 gold contact pins */}
          <rect
            x="8"
            y="16"
            width="18"
            height="20"
            rx="2"
            fill="#18181c"
            stroke={HW_STROKE}
            strokeWidth="1.1"
          />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((pin) => (
            <rect
              key={pin}
              x="9.5"
              y={17.7 + pin * 2.15}
              width="6.5"
              height="1.35"
              rx="0.4"
              fill={`url(#${uid}-gold)`}
            />
          ))}
          {/* Shielded S/FTP nickel EMI collar or standard crimp neck */}
          <rect
            x="24"
            y="15"
            width="11"
            height="22"
            rx="1.8"
            fill={shielded ? `url(#${uid}-metal)` : '#232329'}
            stroke="#09090b"
            strokeWidth="0.9"
          />
          {/* Top snagless latch hood */}
          <path
            d="M15 14.5H33C35 14.5 36.5 16 36.5 17.5H15Z"
            fill={bootColor}
            fillOpacity="0.88"
          />
          {/* Segmented molded strain-relief boot */}
          <path
            d="M35 15.5H50L60 20.5V31.5L50 36.5H35Z"
            fill={bootColor}
            stroke="#09090b"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          {[40, 44.5, 49].map((gx) => (
            <line
              key={gx}
              x1={gx}
              y1="17.5"
              x2={gx}
              y2="34.5"
              stroke="#09090b"
              strokeOpacity="0.42"
              strokeWidth="1.3"
            />
          ))}
        </g>
      );

    case 'lc-duplex':
      return (
        <g data-plug-type="lc-duplex">
          {/* Twin 1.25mm white zirconia ceramic LC ferrules (Tx / Rx) */}
          <rect
            x="6"
            y="17.2"
            width="10"
            height="3.4"
            rx="1.5"
            fill={`url(#${uid}-ceramic)`}
            stroke="#27272a"
            strokeWidth="0.7"
          />
          <rect
            x="6"
            y="31.4"
            width="10"
            height="3.4"
            rx="1.5"
            fill={`url(#${uid}-ceramic)`}
            stroke="#27272a"
            strokeWidth="0.7"
          />
          {/* Duplex LC bodies */}
          <rect
            x="15"
            y="15"
            width="19"
            height="8"
            rx="1.5"
            fill={bootColor}
            stroke="#09090b"
            strokeOpacity="0.5"
            strokeWidth="0.9"
          />
          <rect
            x="15"
            y="29"
            width="19"
            height="8"
            rx="1.5"
            fill={bootColor}
            stroke="#09090b"
            strokeOpacity="0.5"
            strokeWidth="0.9"
          />
          {/* Joining duplex polarity clip */}
          <rect
            x="25"
            y="13.8"
            width="12"
            height="24.4"
            rx="2"
            fill={`url(#${uid}-chassis)`}
            stroke={HW_STROKE}
            strokeWidth="1"
          />
          {/* Uniboot Y-transition strain relief */}
          <path
            d="M37 16.5H47L60 21.8V30.2L47 35.5H37Z"
            fill="#27272e"
            stroke="#09090b"
            strokeWidth="0.95"
          />
        </g>
      );

    case 'sc-apc':
      return (
        <g data-plug-type="sc-apc">
          {/* 8-degree angled APC zirconia ceramic ferrule */}
          <path
            d="M7 23.2L16 23.2V28.8L5.5 28.8Z"
            fill={`url(#${uid}-ceramic)`}
            stroke="#27272a"
            strokeWidth="0.75"
          />
          {/* Push-pull keyed SC/APC Leaf green housing */}
          <rect
            x="15"
            y="16"
            width="26"
            height="20"
            rx="2.2"
            fill="#4cbc64"
            stroke="#09090b"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          {/* SC top alignment key */}
          <rect x="21" y="13.8" width="9" height="2.4" rx="0.8" fill="#4cbc64" />
          {/* Ribbed green strain boot */}
          <path
            d="M41 18.2H50L60 22V30L50 33.8H41Z"
            fill="#1f883d"
            stroke="#09090b"
            strokeOpacity="0.5"
            strokeWidth="0.95"
          />
        </g>
      );

    case 'mpo':
      return (
        <g data-plug-type="mpo">
          {/* Precision MTP/MPO guide pins + multi-fiber ferrule block */}
          <line x1="6" y1="18.5" x2="13" y2="18.5" stroke="#d4d4d8" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="6" y1="33.5" x2="13" y2="33.5" stroke="#d4d4d8" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="10" y="17" width="6" height="18" rx="1.2" fill="#18181c" stroke="#3f3f46" strokeWidth="0.8" />
          {/* Wide push-pull MPO coupling sleeve */}
          <rect
            x="15"
            y="14"
            width="27"
            height="24"
            rx="2.5"
            fill={bootColor}
            stroke="#09090b"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          {/* White alignment key dot */}
          <circle cx="24" cy="18.5" r="1.7" fill="#fafafa" />
          <path
            d="M42 17.5H50L60 21.5V30.5L50 34.5H42Z"
            fill="#232329"
            stroke="#09090b"
            strokeWidth="1"
          />
        </g>
      );

    case 'sfp-dac':
    case 'qsfp-dac': {
      const isQsfp = type === 'qsfp-dac';
      const h = isQsfp ? 24 : 18;
      const y = 26 - h / 2;
      return (
        <g data-plug-type={type}>
          {/* Pull-tab elastomer bail loop sticking out past the transceiver face */}
          <path
            d={`M9 ${y + 3}H4C2.6 ${y + 3} 2 ${y + 4.5} 2 ${y + h / 2}C2 ${y + h - 4.5} 2.6 ${y + h - 3} 4 ${y + h - 3}H9`}
            fill="none"
            stroke={bootColor}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Die-cast zinc MSA transceiver shell */}
          <rect
            x="9"
            y={y}
            width="37"
            height={h}
            rx="2"
            fill={`url(#${uid}-metal)`}
            stroke={HW_STROKE}
            strokeWidth="1.15"
          />
          {/* Edge-card gold PCB fingers hint + latch collar */}
          <rect x="11.5" y={y + 3} width="5" height={h - 6} rx="1" fill="#141418" />
          <rect x="38" y={y + 1.5} width="4.5" height={h - 3} rx="0.8" fill={bootColor} />
          {/* Heavy overmolded twinax / AOC strain boot */}
          <path
            d={`M46 ${y + 2}H53L60 21.5V30.5L53 ${y + h - 2}H46Z`}
            fill="#1f1f24"
            stroke="#09090b"
            strokeWidth="1"
          />
        </g>
      );
    }

    case 'db9':
      return (
        <g data-plug-type="db9">
          {/* D-Sub trapezoidal metal shield + 2 long jackscrews */}
          <rect x="9" y="15" width="7" height="22" rx="1.5" fill={`url(#${uid}-metal)`} stroke="#09090b" strokeWidth="0.9" />
          <line x1="6" y1="13" x2="22" y2="13" stroke="#a1a1aa" strokeWidth="2" strokeLinecap="round" />
          <line x1="6" y1="39" x2="22" y2="39" stroke="#a1a1aa" strokeWidth="2" strokeLinecap="round" />
          {/* Trapezoidal backshell hood */}
          <path
            d="M16 12.5H39L48 18.5V33.5L39 39.5H16Z"
            fill={`url(#${uid}-chassis)`}
            stroke={HW_STROKE}
            strokeWidth="1.1"
          />
          <rect x="48" y="20.5" width="12" height="11" rx="1.8" fill="#232329" />
        </g>
      );

    case 'usb-c':
      return (
        <g data-plug-type="usb-c">
          {/* Reversible rounded-stadium Type-C nickel tongue */}
          <rect
            x="9"
            y="20"
            width="13"
            height="12"
            rx="4.5"
            fill={`url(#${uid}-metal)`}
            stroke="#09090b"
            strokeWidth="0.95"
          />
          {/* Anodized overmold shell */}
          <rect
            x="22"
            y="16.5"
            width="24"
            height="19"
            rx="3.5"
            fill="#1f1f24"
            stroke={HW_STROKE}
            strokeWidth="1.05"
          />
          <rect x="41" y="18" width="3" height="16" rx="1" fill={bootColor} />
          <path d="M46 20H54L60 22.5V29.5L54 32H46Z" fill="#27272e" />
        </g>
      );

    case 'iec-c14':
    case 'iec-c13': {
      const isC14 = type === 'iec-c14';
      return (
        <g data-plug-type={type}>
          {/* 3 brass/nickel AC blades (C14 plug) or shrouded socket face (C13) */}
          {isC14 ? (
            <g>
              <rect x="6.5" y="18" width="9" height="2.4" rx="0.6" fill={`url(#${uid}-gold)`} />
              <rect x="6.5" y="24.8" width="10.5" height="2.4" rx="0.6" fill={`url(#${uid}-metal)`} />
              <rect x="6.5" y="31.6" width="9" height="2.4" rx="0.6" fill={`url(#${uid}-gold)`} />
            </g>
          ) : (
            <rect x="10" y="16" width="7" height="20" rx="1.5" fill="#111115" stroke="#3f3f46" strokeWidth="0.9" />
          )}
          {/* Heavy molded IEC 60320 elastomer body + PDU feed color ring */}
          <path
            d="M16 13.5H41L50 18.5V33.5L41 38.5H16Z"
            fill="#1c1c21"
            stroke={HW_STROKE}
            strokeWidth="1.15"
          />
          <rect x="37" y="14.8" width="4" height="22.4" rx="1" fill={bootColor} />
          <rect x="50" y="20" width="10" height="12" rx="2" fill="#27272e" />
        </g>
      );
    }

    case 'coax-sma':
      return (
        <g data-plug-type="coax-sma">
          {/* Gold center RF pin + PTFE dielectric + knurled hex nut */}
          <line x1="6" y1="26" x2="14" y2="26" stroke={`url(#${uid}-gold)`} strokeWidth="2.2" strokeLinecap="round" />
          <rect
            x="13"
            y="17.5"
            width="16"
            height="17"
            rx="2"
            fill={`url(#${uid}-gold)`}
            stroke="#09090b"
            strokeOpacity="0.55"
            strokeWidth="0.95"
          />
          {[16.5, 20, 23.5, 26.5].map((kx) => (
            <line key={kx} x1={kx} y1="18.5" x2={kx} y2="33.5" stroke="#09090b" strokeOpacity="0.38" strokeWidth="1" />
          ))}
          {/* Crimp ferrule + heat-shrink sleeve */}
          <rect x="29" y="19.5" width="16" height="13" rx="1.5" fill={`url(#${uid}-metal)`} stroke="#09090b" strokeWidth="0.9" />
          <rect x="45" y="21" width="15" height="10" rx="1.5" fill="#1f1f24" />
        </g>
      );
  }
}

export interface PatchCordProps extends React.ComponentProps<'div'> {
  /** Cable medium slug (Marrow or NetBox slug, e.g. `"cat6a"`, `"mmf-om4"`, `"smf-os2"`, `"pon-apc"`, `"dac-twinax"`, `"aoc"`, `"mpo-12"`, `"console-rollover"`, `"power-iec"`, `"coax-rf"`). @default "cat6a" */
  media?: CableMedia | string;
  /** Override left connector termination. */
  connectorA?: PatchConnectorType;
  /** Override right connector termination. */
  connectorB?: PatchConnectorType;
  /** Center heat-shrink sleeve label (e.g. `"SW1:01 ↔ PP1:01"`, `"OM4 · 2.0m"`, `"PDU-A · C13"`). */
  label?: string;
  /** Physical cord length callout (`"0.5m"`, `"2.0m"`, `"15m"`). */
  lengthLabel?: string;
  /** Line rate or gauge callout (`"10G"`, `"25G"`, `"100G"`, `"14AWG"`). */
  speed?: string;
  /** PoE power tier (`"af"`, `"at"`, `"bt"`, or `true`). */
  poe?: boolean | 'af' | 'at' | 'bt';
  /** Optical duplex / MPO fiber polarity (`"A-B"` straight, `"A-A"` crossover, `"type-a"`, `"type-b"`, `"type-c"`). */
  polarity?: FiberPolarity;
  /** Render shielded foil/braid S/FTP collar on RJ45 terminations. */
  shielded?: boolean;
  /** Redundant power feed identifier (`"A"` Saffron or `"B"` Night). */
  feed?: 'A' | 'B';
  /** Operational link status. @default "up" */
  status?: DeviceStatus;
  /** Jacket / boot signal hex override. */
  color?: string;
  /** Optional CAD anchor routing mode (renders a catenary Bezier patch cord between two port anchors). */
  fromAnchor?: Pick<PortAnchor, 'x' | 'y'>;
  /** Destination CAD port anchor when routing across a rack assembly. */
  toAnchor?: Pick<PortAnchor, 'x' | 'y'>;
  /** Gravity sag in SVG units when `fromAnchor` and `toAnchor` are set. @default 28 */
  sag?: number;
  /** Deterministic SVG `<defs>` ID prefix for headless SSR. */
  idPrefix?: string;
}

/**
 * Physical terminated network patch cord SVG assembly supporting all copper,
 * optical (OM4/OS2/PON/MPO), twinax DAC/AOC, console, serial, IEC power, and RF coax terminations.
 */
export function PatchCord({
  media = 'cat6a',
  connectorA,
  connectorB,
  label,
  lengthLabel,
  speed,
  poe,
  polarity,
  shielded,
  feed,
  status = 'up',
  color,
  fromAnchor,
  toAnchor,
  sag = 28,
  idPrefix,
  className,
  ...props
}: PatchCordProps) {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId, idPrefix);
  const canonical = normalizeCableMedia(media);
  const spec = CABLE_MEDIA_CATALOG[canonical];
  const [defA, defB] = defaultConnectorsForMedia(canonical);
  const plugA = connectorA ?? defA;
  const plugB = connectorB ?? defB;
  const poeText = formatPoeTier(poe);

  const jacketColor =
    color ??
    (status !== 'up'
      ? SIGNAL_HEX[status]
      : feed === 'B'
        ? '#58a9e9'
        : feed === 'A'
          ? '#f2af54'
          : poeText
            ? '#f2af54'
            : spec.jacketHex);

  const isShielded = shielded ?? (canonical === 'cat6a' || canonical === 'cat8');
  const isHeavyJacket =
    canonical === 'dac-twinax' ||
    canonical === 'aoc' ||
    canonical === 'power-iec' ||
    canonical === 'mpo-12' ||
    canonical === 'mpo-24' ||
    canonical === 'cat8';
  const isDuplexFiber = canonical === 'mmf-om4' || canonical === 'smf-os2';

  // Mode B: Direct CAD PortAnchor -> PortAnchor catenary patch routing
  if (fromAnchor && toAnchor) {
    const minX = Math.min(fromAnchor.x, toAnchor.x) - 16;
    const minY = Math.min(fromAnchor.y, toAnchor.y) - 16;
    const maxX = Math.max(fromAnchor.x, toAnchor.x) + 16;
    const maxY = Math.max(fromAnchor.y, toAnchor.y) + sag + 36;
    const route = resolvePatchCordPath(fromAnchor, toAnchor, sag);

    return (
      <div
        data-patch-cord=""
        data-cable-media={canonical}
        data-patch-mode="anchor-route"
        className={cn('inline-flex w-full', className)}
        {...props}
      >
        <svg
          viewBox={`${minX} ${minY} ${Math.max(32, maxX - minX)} ${Math.max(32, maxY - minY)}`}
          className="w-full overflow-visible"
          role="img"
          aria-label={`${spec.label} patch route`}
        >
          <path
            d={route.d}
            fill="none"
            stroke="#09090b"
            strokeOpacity="0.55"
            strokeWidth={isHeavyJacket ? 7.5 : 5.5}
            strokeLinecap="round"
          />
          <path
            d={route.d}
            fill="none"
            stroke={jacketColor}
            strokeWidth={isHeavyJacket ? 5 : 3.5}
            strokeLinecap="round"
            strokeDasharray={status === 'planned' ? '3 6' : undefined}
          />
          <circle cx={fromAnchor.x} cy={fromAnchor.y} r="5.5" fill={jacketColor} stroke="#09090b" strokeWidth="1.2" />
          <circle cx={toAnchor.x} cy={toAnchor.y} r="5.5" fill={jacketColor} stroke="#09090b" strokeWidth="1.2" />
        </svg>
      </div>
    );
  }

  // Mode A: Full industrial-design horizontal terminated patch assembly (`360 x 56`)
  const W = 360;
  const H = 56;
  const sleeveTokens = [
    label ?? spec.shortLabel,
    polarity ? polarity.toUpperCase() : undefined,
    poeText ?? (feed ? `FEED-${feed}` : undefined) ?? speed ?? lengthLabel,
  ].filter(Boolean);
  const sleeveText = sleeveTokens.slice(0, 2).join(' · ');
  const sleeveW = Math.max(76, Math.min(164, sleeveText.length * 6.5 + 20));
  const sleeveX = (W - sleeveW) / 2;

  return (
    <div
      data-patch-cord=""
      data-cable-media={canonical}
      data-plug-a={plugA}
      data-plug-b={plugB}
      className={cn('inline-flex w-full max-w-[420px] flex-col gap-1.5', className)}
      {...props}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-14 w-full overflow-visible select-none"
        role="img"
        aria-label={`${spec.label} patch cord (${plugA} to ${plugB})`}
      >
        <HardwareCadDefs uid={uid} />

        {/* Cable Jacket Span (`x: 58 -> 302`) */}
        {isDuplexFiber ? (
          polarity === 'A-B' || polarity === 'type-b' ? (
            /* Duplex crossover polarity weave (Tx -> Rx twist at center) */
            <g data-fiber-polarity={polarity}>
              <path
                d="M 58 22.5 C 135 22.5, 225 29.5, 302 29.5"
                fill="none"
                stroke="#09090b"
                strokeOpacity="0.55"
                strokeWidth="5"
              />
              <path
                d="M 58 22.5 C 135 22.5, 225 29.5, 302 29.5"
                fill="none"
                stroke={jacketColor}
                strokeWidth="3.2"
              />
              <path
                d="M 58 29.5 C 135 29.5, 225 22.5, 302 22.5"
                fill="none"
                stroke="#09090b"
                strokeOpacity="0.65"
                strokeWidth="5"
              />
              <path
                d="M 58 29.5 C 135 29.5, 225 22.5, 302 22.5"
                fill="none"
                stroke={jacketColor}
                strokeWidth="3.2"
              />
            </g>
          ) : (
            /* Parallel zipcord duplex fiber jacket */
            <g data-fiber-polarity={polarity ?? 'straight'}>
              <line x1="58" y1="23" x2="302" y2="23" stroke="#09090b" strokeOpacity="0.55" strokeWidth="4.8" />
              <line x1="58" y1="29" x2="302" y2="29" stroke="#09090b" strokeOpacity="0.55" strokeWidth="4.8" />
              <line x1="58" y1="23" x2="302" y2="23" stroke={jacketColor} strokeWidth="3.1" />
              <line x1="58" y1="29" x2="302" y2="29" stroke={jacketColor} strokeWidth="3.1" />
            </g>
          )
        ) : (
          /* Single round / heavy twinax / power jacket with subtle specular sheen */
          <g>
            <path
              d="M 58 26 Q 180 30 302 26"
              fill="none"
              stroke="#09090b"
              strokeOpacity="0.6"
              strokeWidth={isHeavyJacket ? 10 : 7.2}
              strokeLinecap="round"
            />
            <path
              d="M 58 26 Q 180 30 302 26"
              fill="none"
              stroke={jacketColor}
              strokeWidth={isHeavyJacket ? 7.6 : 5}
              strokeLinecap="round"
              strokeDasharray={
                status === 'planned'
                  ? '4 6'
                  : status === 'degraded'
                    ? '12 5'
                    : undefined
              }
            />
            <path
              d="M 60 24.6 Q 180 28.6 300 24.6"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.22"
              strokeWidth={isHeavyJacket ? 1.5 : 1.1}
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Center Heat-Shrink Circuit Identification Label Sleeve */}
        <g transform={`translate(${sleeveX}, 17)`}>
          <rect
            x="0"
            y="0"
            width={sleeveW}
            height="20"
            rx="3.5"
            fill="var(--card)"
            stroke={HW_STROKE}
            strokeWidth="1"
          />
          <rect x="0" y="0" width="4" height="20" rx="1.5" fill={jacketColor} />
          <text
            x={sleeveW / 2 + 2}
            y="13.2"
            textAnchor="middle"
            fill="var(--foreground)"
            fontSize="9.5"
            fontFamily="var(--font-mono), ui-monospace, monospace"
            fontWeight="600"
          >
            {sleeveText}
          </text>
        </g>

        {/* Left Terminated Connector Plug */}
        <TerminatedPlugSvg
          uid={uid}
          type={plugA}
          bootColor={jacketColor}
          shielded={isShielded}
        />

        {/* Right Terminated Connector Plug (mirrored horizontally) */}
        <g transform={`translate(${W}, 0) scale(-1, 1)`}>
          <TerminatedPlugSvg
            uid={uid}
            type={plugB}
            bootColor={jacketColor}
            shielded={isShielded}
          />
        </g>
      </svg>
    </div>
  );
}
