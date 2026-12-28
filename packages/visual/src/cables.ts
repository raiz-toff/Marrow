/**
 * Pure-SVG physical cabling visualizers (`PatchCord` & `LagBundle`) for the
 * Marrow Cable Inspector — 1:1 visual parity with `@marrow/ui` `<PatchCord />`
 * and `<LagBundle />` with zero React dependency.
 */
import { escapeHtml as esc } from './escape.js';
import {
  HW_PORT_STROKE,
  PORT_SIGNAL_HEX,
  hardwareDefsSvg,
  type PortResolutionLinkInput,
} from './ports.js';

export type CablePlugKind =
  | 'rj45'
  | 'lc-duplex'
  | 'sc-apc'
  | 'sfp-dac'
  | 'qsfp-dac'
  | 'db9'
  | 'usb-c'
  | 'iec-c14'
  | 'coax-sma';

export function resolveCablePlugKind(
  link: Pick<PortResolutionLinkInput, 'kind' | 'speed' | 'mode' | 'encap'>,
  portName?: string,
): CablePlugKind {
  const p = (portName ?? '').trim();
  const isHigh = link.speed === '40G' || link.speed === '100G' || link.speed === '400G';
  if (link.kind === 'power') return 'iec-c14';
  if (link.kind === 'serial') return 'db9';
  if (link.kind === 'wireless') return 'coax-sma';
  if (link.kind === 'dac') return isHigh || /^qsfp/i.test(p) ? 'qsfp-dac' : 'sfp-dac';
  if (link.kind === 'fiber') {
    if (/^(?:pon|gpon|xgs)/i.test(p)) return 'sc-apc';
    return 'lc-duplex';
  }
  if (/^usb/i.test(p)) return 'usb-c';
  if (/^(?:pon|gpon|xgs)/i.test(p)) return 'sc-apc';
  if (/^qsfp/i.test(p)) return 'qsfp-dac';
  if (/^sfp/i.test(p)) return 'lc-duplex';
  return 'rj45';
}

function resolveJacketHex(link: PortResolutionLinkInput): string {
  if (link.color) return link.color;
  if (link.status === 'down') return '#fc7145';
  if (link.status === 'degraded') return '#f2af54';
  if (link.kind === 'power') return '#f2af54';
  if (link.kind === 'fiber') return '#19A9B8';
  if (link.kind === 'dac') return '#4cbc64';
  if (link.kind === 'console') return '#19A9B8';
  if (link.mode === 'tunnel' || link.encap) return '#19A9B8';
  return '#58a9e9';
}

function renderPlugSvg(
  uid: string,
  type: CablePlugKind,
  bootColor: string,
  side: 'left' | 'right',
): string {
  const u = esc(uid);
  const bc = esc(bootColor);
  let inner = '';

  switch (type) {
    case 'rj45': {
      const pins = [0, 1, 2, 3, 4, 5, 6, 7]
        .map(
          (i) =>
            `<rect x="9.5" y="${(17.7 + i * 2.15).toFixed(2)}" width="6.5" height="1.35" rx="0.4" fill="url(#${u}-gold)"/>`,
        )
        .join('');
      const ribs = [40, 44.5, 49]
        .map(
          (gx) =>
            `<line x1="${gx}" y1="17.5" x2="${gx}" y2="34.5" stroke="#09090b" stroke-opacity="0.42" stroke-width="1.3"/>`,
        )
        .join('');
      inner =
        `<rect x="8" y="16" width="18" height="20" rx="2" fill="#18181c" stroke="${HW_PORT_STROKE}" stroke-width="1.1"/>` +
        pins +
        `<rect x="24" y="15" width="11" height="22" rx="1.8" fill="url(#${u}-metal)" stroke="#09090b" stroke-width="0.9"/>` +
        `<path d="M15 14.5H33C35 14.5 36.5 16 36.5 17.5H15Z" fill="${bc}" fill-opacity="0.88"/>` +
        `<path d="M35 15.5H50L60 20.5V31.5L50 36.5H35Z" fill="${bc}" stroke="#09090b" stroke-opacity="0.55" stroke-width="1"/>` +
        ribs;
      break;
    }

    case 'lc-duplex':
      inner =
        `<rect x="6" y="17.2" width="10" height="3.4" rx="1.5" fill="url(#${u}-ceramic)" stroke="#27272a" stroke-width="0.7"/>` +
        `<rect x="6" y="31.4" width="10" height="3.4" rx="1.5" fill="url(#${u}-ceramic)" stroke="#27272a" stroke-width="0.7"/>` +
        `<rect x="15" y="15" width="19" height="8" rx="1.5" fill="${bc}" stroke="#09090b" stroke-opacity="0.5" stroke-width="0.9"/>` +
        `<rect x="15" y="29" width="19" height="8" rx="1.5" fill="${bc}" stroke="#09090b" stroke-opacity="0.5" stroke-width="0.9"/>` +
        `<rect x="25" y="13.8" width="12" height="24.4" rx="2" fill="url(#${u}-chassis)" stroke="${HW_PORT_STROKE}" stroke-width="1"/>` +
        `<path d="M37 16.5H47L60 21.8V30.2L47 35.5H37Z" fill="#27272e" stroke="#09090b" stroke-width="0.95"/>`;
      break;

    case 'sc-apc':
      inner =
        `<path d="M7 23.2L16 23.2V28.8L5.5 28.8Z" fill="url(#${u}-ceramic)" stroke="#27272a" stroke-width="0.75"/>` +
        `<rect x="15" y="16" width="26" height="20" rx="2.2" fill="#4cbc64" stroke="#09090b" stroke-opacity="0.55" stroke-width="1"/>` +
        `<rect x="21" y="13.8" width="9" height="2.4" rx="0.8" fill="#4cbc64"/>` +
        `<path d="M41 18.2H50L60 22V30L50 33.8H41Z" fill="#1f883d" stroke="#09090b" stroke-opacity="0.5" stroke-width="0.95"/>`;
      break;

    case 'sfp-dac':
    case 'qsfp-dac': {
      const h = type === 'qsfp-dac' ? 24 : 18;
      const y = 26 - h / 2;
      inner =
        `<path d="M9 ${y + 3}H4C2.6 ${y + 3} 2 ${y + 4.5} 2 ${y + h / 2}C2 ${y + h - 4.5} 2.6 ${y + h - 3} 4 ${y + h - 3}H9" fill="none" stroke="${bc}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<rect x="9" y="${y}" width="37" height="${h}" rx="2" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        `<rect x="11.5" y="${y + 3}" width="5" height="${h - 6}" rx="1" fill="#141418"/>` +
        `<rect x="38" y="${y + 1.5}" width="4.5" height="${h - 3}" rx="0.8" fill="${bc}"/>` +
        `<path d="M46 ${y + 2}H53L60 21.5V30.5L53 ${y + h - 2}H46Z" fill="#1f1f24" stroke="#09090b" stroke-width="1"/>`;
      break;
    }

    case 'db9':
      inner =
        `<rect x="9" y="15" width="7" height="22" rx="1.5" fill="url(#${u}-metal)" stroke="#09090b" stroke-width="0.9"/>` +
        `<line x1="6" y1="13" x2="22" y2="13" stroke="#a1a1aa" stroke-width="2" stroke-linecap="round"/>` +
        `<line x1="6" y1="39" x2="22" y2="39" stroke="#a1a1aa" stroke-width="2" stroke-linecap="round"/>` +
        `<path d="M16 12.5H39L48 18.5V33.5L39 39.5H16Z" fill="url(#${u}-chassis)" stroke="${HW_PORT_STROKE}" stroke-width="1.1"/>` +
        `<rect x="48" y="20.5" width="12" height="11" rx="1.8" fill="#232329"/>`;
      break;

    case 'usb-c':
      inner =
        `<rect x="9" y="20" width="13" height="12" rx="4.5" fill="url(#${u}-metal)" stroke="#09090b" stroke-width="0.95"/>` +
        `<rect x="22" y="16.5" width="24" height="19" rx="3.5" fill="#1f1f24" stroke="${HW_PORT_STROKE}" stroke-width="1.05"/>` +
        `<rect x="41" y="18" width="3" height="16" rx="1" fill="${bc}"/>` +
        `<path d="M46 20H54L60 22.5V29.5L54 32H46Z" fill="#27272e"/>`;
      break;

    case 'iec-c14':
      inner =
        `<rect x="6.5" y="18" width="9" height="2.4" rx="0.6" fill="url(#${u}-gold)"/>` +
        `<rect x="6.5" y="24.8" width="10.5" height="2.4" rx="0.6" fill="url(#${u}-metal)"/>` +
        `<rect x="6.5" y="31.6" width="9" height="2.4" rx="0.6" fill="url(#${u}-gold)"/>` +
        `<path d="M16 13.5H41L50 18.5V33.5L41 38.5H16Z" fill="#1c1c21" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        `<rect x="37" y="14.8" width="4" height="22.4" rx="1" fill="${bc}"/>` +
        `<rect x="50" y="20" width="10" height="12" rx="2" fill="#27272e"/>`;
      break;

    case 'coax-sma':
      inner =
        `<line x1="6" y1="26" x2="14" y2="26" stroke="url(#${u}-gold)" stroke-width="2.2" stroke-linecap="round"/>` +
        `<rect x="13" y="17.5" width="16" height="17" rx="2" fill="url(#${u}-gold)" stroke="#78350f" stroke-width="0.95"/>` +
        `<rect x="29" y="20" width="19" height="12" rx="2" fill="#1c1c21" stroke="${HW_PORT_STROKE}" stroke-width="1"/>` +
        `<path d="M48 21.5H54L60 23.5V28.5L54 30.5H48Z" fill="${bc}"/>`;
      break;
  }

  return side === 'right'
    ? `<g transform="translate(360, 0) scale(-1, 1)">${inner}</g>`
    : `<g>${inner}</g>`;
}

/**
 * Render a pure-SVG `<PatchCord />` specimen (`360×54`) matching `@marrow/ui`,
 * with real physical connector plugs on both ends and a center circuit sleeve.
 */
export function renderPatchCordSvg(
  link: PortResolutionLinkInput,
  opts: { uid?: string; label?: string } = {},
): string {
  const uid = opts.uid ?? 'm-hw-cable';
  const plugA = resolveCablePlugKind(link, link.from.port);
  const plugB = resolveCablePlugKind(link, link.to.port);
  const jacket = resolveJacketHex(link);
  const isDuplex = plugA === 'lc-duplex' || plugB === 'lc-duplex';
  const isTunnel = link.mode === 'tunnel' || Boolean(link.encap) || link.kind === 'virtual';

  const sleeveText =
    opts.label ??
    ([
      link.speed,
      link.encap ? link.encap.toUpperCase() : link.kind ? link.kind.toUpperCase() : undefined,
      link.poe ? `PoE${link.poe === 'bt' ? '++' : link.poe === 'at' ? '+' : ''}` : undefined,
    ]
      .filter(Boolean)
      .join(' · ') ||
      'PATCH');
  const sleeveW = Math.max(66, Math.min(168, sleeveText.length * 6.4 + 20));
  const sleeveX = Math.round(180 - sleeveW / 2);

  const jacketSvg = isDuplex
    ? `<path d="M 58 22.8 Q 180 26.8 302 22.8" fill="none" stroke="#09090b" stroke-opacity="0.55" stroke-width="5.2" stroke-linecap="round"/>` +
      `<path d="M 58 29.2 Q 180 33.2 302 29.2" fill="none" stroke="#09090b" stroke-opacity="0.55" stroke-width="5.2" stroke-linecap="round"/>` +
      `<path d="M 58 22.8 Q 180 26.8 302 22.8" fill="none" stroke="${esc(jacket)}" stroke-width="3.1" stroke-linecap="round"/>` +
      `<path d="M 58 29.2 Q 180 33.2 302 29.2" fill="none" stroke="${esc(jacket)}" stroke-width="3.1" stroke-linecap="round"/>`
    : `<path d="M 58 26 Q 180 30 302 26" fill="none" stroke="#09090b" stroke-opacity="0.55" stroke-width="7.8" stroke-linecap="round"/>` +
      `<path d="M 58 26 Q 180 30 302 26" fill="none" stroke="${esc(jacket)}" stroke-width="5.2" stroke-linecap="round"${
        isTunnel || link.status === 'down' ? ' stroke-dasharray="8 5"' : ''
      }/>` +
      `<path d="M 60 24.6 Q 180 28.6 300 24.6" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1.2" stroke-linecap="round"/>`;

  return (
    `<svg viewBox="0 0 360 54" class="m-cable-svg" role="img" aria-label="${esc(sleeveText)} patch cord">` +
    `<defs>${hardwareDefsSvg(uid)}</defs>` +
    jacketSvg +
    `<g transform="translate(${sleeveX}, 17)">` +
    `<rect x="0" y="0" width="${sleeveW}" height="20" rx="4" fill="var(--panel)" stroke="${HW_PORT_STROKE}" stroke-width="1"/>` +
    `<rect x="0" y="0" width="4" height="20" rx="1.5" fill="${esc(jacket)}"/>` +
    `<text x="${(sleeveW / 2 + 2).toFixed(1)}" y="13.2" text-anchor="middle" fill="var(--ink)" font-size="9.5" font-family="var(--font-mono)" font-weight="600">${esc(
      sleeveText,
    )}</text>` +
    `</g>` +
    renderPlugSvg(uid, plugA, jacket, 'left') +
    renderPlugSvg(uid, plugB, jacket, 'right') +
    `</svg>`
  );
}

/**
 * Render a pure-SVG `<LagBundle />` specimen for multi-member LACP / port-channel
 * links (`lag:`), showing parallel member strands + midpoint LACP aggregation collar.
 */
export function renderLagBundleSvg(
  members: readonly PortResolutionLinkInput[],
  opts: { uid?: string; lagName: string; fromName: string; toName: string } = {
    lagName: 'po1',
    fromName: 'from',
    toName: 'to',
  },
): string {
  const uid = opts.uid ?? 'm-hw-lag';
  const count = Math.max(1, members.length);
  const spacing = 13;
  const span = (count - 1) * spacing;
  const viewW = 360;
  const viewH = Math.max(76, span + 54);
  const midY = viewH / 2 + 4;
  const startY = midY - span / 2;
  const startX = 24;
  const endX = viewW - 24;
  const midX = viewW / 2;
  const collarH = span + 22;

  const strands = members
    .map((m, idx) => {
      const sy = startY + idx * spacing;
      const st = m.status || 'up';
      const color =
        st === 'down'
          ? '#fc7145'
          : st === 'degraded'
            ? '#f2af54'
            : (m.color ?? '#19A9B8');
      const dash = st === 'down' ? ' stroke-dasharray="4 3"' : st === 'degraded' ? ' stroke-dasharray="7 3"' : '';
      const dotHex = PORT_SIGNAL_HEX[st] ?? '#4cbc64';
      return (
        `<line x1="${startX}" y1="${sy}" x2="${endX}" y2="${sy}" stroke="${esc(color)}" stroke-width="2.1"${dash}/>` +
        `<circle cx="${startX}" cy="${sy}" r="3.2" fill="${esc(dotHex)}" stroke="#09090b" stroke-width="0.9"/>` +
        `<circle cx="${endX}" cy="${sy}" r="3.2" fill="${esc(dotHex)}" stroke="#09090b" stroke-width="0.9"/>`
      );
    })
    .join('');

  const upCount = members.filter((m) => (m.status || 'up') === 'up').length;
  const speed = members[0]?.speed;
  const badgeText = `${opts.lagName.toUpperCase()} · ${upCount}/${count}${speed ? ` × ${speed}` : ''} LACP`;
  const pillW = Math.max(120, Math.min(220, badgeText.length * 5.8 + 20));

  return (
    `<svg viewBox="0 0 ${viewW} ${viewH}" class="m-cable-svg" role="img" aria-label="${esc(badgeText)}">` +
    `<defs>${hardwareDefsSvg(uid)}</defs>` +
    strands +
    `<rect x="${midX - 15}" y="${(midY - collarH / 2).toFixed(1)}" width="30" height="${collarH}" rx="15" fill="color-mix(in srgb, var(--bg) 72%, transparent)" stroke="${HW_PORT_STROKE}" stroke-width="1.4"/>` +
    `<g transform="translate(${(midX - pillW / 2).toFixed(1)}, 3)">` +
    `<rect x="0" y="0" width="${pillW}" height="18" rx="9" fill="var(--panel)" stroke="${HW_PORT_STROKE}" stroke-width="1"/>` +
    `<text x="${(pillW / 2).toFixed(1)}" y="12.2" text-anchor="middle" fill="var(--ink)" font-size="8.8" font-weight="700" font-family="var(--font-mono)">${esc(
      badgeText,
    )}</text>` +
    `</g>` +
    `</svg>`
  );
}
