/**
 * Pure-SVG precision CAD port renderers, matte anodized hardware `<defs>`, and
 * deterministic device-port synthesis shared by `@marrow/render-svg` and
 * `@marrow/runtime` (1:1 visual parity with `@marrow/ui` `<*Port />` & `<DeviceNode />`).
 */
import type { DeviceInterface, DeviceStatus, LinkKind, LinkMode, LinkSpeed, NetworkDef, PoeMode } from '@marrow/model';
import { escapeHtml as esc } from './escape.js';

export type PortCadMedia =
  | 'rj45'
  | 'sfp+'
  | 'qsfp28'
  | 'pon'
  | 'console'
  | 'usb-c'
  | 'serial'
  | 'power'
  | 'wireless'
  | 'virtual';

export interface PortCadGeometry {
  readonly media: PortCadMedia;
  readonly label: string;
  readonly viewW: number;
  readonly viewH: number;
  readonly dashed?: boolean;
}

export const PORT_CAD_SPECS: Readonly<Record<PortCadMedia, PortCadGeometry>> = {
  rj45: { media: 'rj45', label: 'RJ45', viewW: 64, viewH: 44 },
  'sfp+': { media: 'sfp+', label: 'SFP+', viewW: 76, viewH: 44 },
  qsfp28: { media: 'qsfp28', label: 'QSFP28', viewW: 96, viewH: 44 },
  pon: { media: 'pon', label: 'PON', viewW: 64, viewH: 44 },
  console: { media: 'console', label: 'Console', viewW: 64, viewH: 44 },
  'usb-c': { media: 'usb-c', label: 'USB-C', viewW: 58, viewH: 44 },
  serial: { media: 'serial', label: 'RS-232', viewW: 78, viewH: 44 },
  power: { media: 'power', label: 'IEC Power', viewW: 68, viewH: 44 },
  wireless: { media: 'wireless', label: 'RF Coax', viewW: 64, viewH: 44 },
  virtual: { media: 'virtual', label: 'Virtual', viewW: 64, viewH: 44, dashed: true },
};

export const PORT_SIGNAL_HEX: Readonly<Record<string, string>> = {
  up: '#4cbc64',
  degraded: '#f2af54',
  down: '#fc7145',
  planned: '#737373',
  unknown: '#737373',
};

export const HW_PORT_STROKE =
  'var(--hw-border, color-mix(in srgb, var(--ink) 10%, var(--line)))';
export const HW_PORT_STROKE_SUBTLE =
  'var(--hw-border-subtle, color-mix(in srgb, var(--ink) 6%, var(--line)))';
export const HW_PORT_BEVEL = 'var(--hw-bevel, rgba(255, 255, 255, 0.07))';

/**
 * Matte anodized hardware SVG `<linearGradient>` definitions matching `@marrow/ui`
 * `HardwareCadDefs` (monotonic top-down falloff, zero pale silver fog, light & dark adaptive).
 */
export function hardwareDefsSvg(uid = 'm-hw'): string {
  const u = esc(uid);
  const chassisBase =
    'var(--hw-surface, color-mix(in srgb, var(--panel) 86%, var(--line) 14%))';
  const chassisBot =
    'color-mix(in srgb, color-mix(in srgb, var(--hw-surface, var(--panel)) 78%, var(--bg) 22%) 95.5%, #000000 4.5%)';
  const metalBase =
    'var(--hw-metal, color-mix(in srgb, var(--panel) 48%, var(--line) 52%))';
  const metalBot =
    'color-mix(in srgb, color-mix(in srgb, var(--hw-metal, var(--line)) 62%, var(--bg) 38%) 95%, #000000 5%)';
  const recessBase =
    'var(--hw-recess, color-mix(in srgb, color-mix(in srgb, var(--bg) 65%, var(--line) 35%) 96%, #000000 4%))';

  return [
    `<linearGradient id="${u}-chassis" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="color-mix(in srgb, ${chassisBase} 96%, #ffffff 4%)"/>` +
      `<stop offset="52%" stop-color="color-mix(in srgb, ${chassisBase} 98.5%, #000000 1.5%)"/>` +
      `<stop offset="100%" stop-color="${chassisBot}"/>` +
      `</linearGradient>`,
    `<linearGradient id="${u}-recess" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="color-mix(in srgb, ${recessBase} 96%, #000000 4%)"/>` +
      `<stop offset="100%" stop-color="${recessBase}"/>` +
      `</linearGradient>`,
    `<linearGradient id="${u}-metal" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="color-mix(in srgb, ${metalBase} 95.5%, #ffffff 4.5%)"/>` +
      `<stop offset="52%" stop-color="color-mix(in srgb, ${metalBase} 98%, #000000 2%)"/>` +
      `<stop offset="100%" stop-color="${metalBot}"/>` +
      `</linearGradient>`,
    `<linearGradient id="${u}-bore" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="#050506"/>` +
      `<stop offset="45%" stop-color="#0d0d10"/>` +
      `<stop offset="100%" stop-color="#16161a"/>` +
      `</linearGradient>`,
    `<linearGradient id="${u}-wall" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="#121216"/>` +
      `<stop offset="100%" stop-color="#202026"/>` +
      `</linearGradient>`,
    `<linearGradient id="${u}-gold" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="#fde68a"/>` +
      `<stop offset="42%" stop-color="#f2af54"/>` +
      `<stop offset="100%" stop-color="#92400e"/>` +
      `</linearGradient>`,
    `<linearGradient id="${u}-ceramic" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0%" stop-color="#f4f4f5"/>` +
      `<stop offset="65%" stop-color="#d4d4d8"/>` +
      `<stop offset="100%" stop-color="#a1a1aa"/>` +
      `</linearGradient>`,
  ].join('');
}

function smdLedSvg(x: number, y: number, w: number, h: number, color?: string): string {
  const fill = color ?? '#1c1c22';
  const hi = color ? '0.45' : '0.08';
  return (
    `<g>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${esc(fill)}" stroke="#09090b" stroke-opacity="0.7" stroke-width="0.75"/>` +
    `<rect x="${x + 1}" y="${(y + 0.8).toFixed(1)}" width="${w - 2}" height="1.1" rx="0.5" fill="#ffffff" fill-opacity="${hi}"/>` +
    `</g>`
  );
}

function hexPoints(cx: number, cy: number, r: number, offsetRad = 0): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + offsetRad;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export interface PortInsertRenderOpts {
  uid?: string;
  connected?: boolean;
  status?: string;
  poe?: PoeMode | boolean;
  signalColor?: string;
}

/** Render the inner precision CAD connector vector (`0 0 viewW 44`) for any of Marrow's 10 port media types. */
export function renderPortInsertSvg(
  media: PortCadMedia,
  opts: PortInsertRenderOpts = {},
): string {
  const u = esc(opts.uid ?? 'm-hw');
  const connected = opts.connected ?? true;
  const statusHex = PORT_SIGNAL_HEX[opts.status ?? 'up'] ?? '#4cbc64';
  const leftLed = connected ? statusHex : undefined;
  const rightLed = !connected
    ? undefined
    : opts.poe || media === 'power'
      ? '#f2af54'
      : media === 'sfp+' || media === 'qsfp28' || media === 'pon' || media === 'wireless'
        ? '#19A9B8'
        : undefined;

  switch (media) {
    case 'rj45': {
      const pins = [0, 1, 2, 3, 4, 5, 6, 7]
        .map((i) => {
          const px = (17.1 + i * 4.1).toFixed(2);
          const gx = (17.1 + i * 4.1 - 0.35).toFixed(2);
          return (
            `<rect x="${gx}" y="24.2" width="2.1" height="13.8" rx="0.6" fill="#050506"/>` +
            `<rect x="${px}" y="24.8" width="1.45" height="12.8" rx="0.65" fill="url(#${u}-gold)"/>`
          );
        })
        .join('');
      return (
        `<g>` +
        `<rect x="2" y="2" width="60" height="40" rx="3" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        `<line x1="4.5" y1="3.4" x2="59.5" y2="3.4" stroke="${HW_PORT_BEVEL}" stroke-width="0.9"/>` +
        smdLedSvg(6, 5.2, 9.5, 4.6, leftLed) +
        smdLedSvg(48.5, 5.2, 9.5, 4.6, rightLed) +
        `<path d="M25 5.2H39V9.8H44.5V14.2H54.5V38.5H9.5V14.2H19.5V9.8H25V5.2Z" fill="url(#${u}-bore)" stroke="#09090b" stroke-width="1.1" stroke-linejoin="round"/>` +
        `<path d="M9.5 38.5L14.5 33.2H49.5L54.5 38.5Z" fill="url(#${u}-wall)"/>` +
        `<rect x="14.5" y="17.5" width="35" height="15.7" rx="1" fill="#070709" stroke="#27272f" stroke-width="0.6"/>` +
        `<rect x="9.8" y="20" width="2.2" height="10" rx="0.7" fill="url(#${u}-metal)"/>` +
        `<rect x="52" y="20" width="2.2" height="10" rx="0.7" fill="url(#${u}-metal)"/>` +
        pins +
        `</g>`
      );
    }

    case 'sfp+': {
      const tabs = [12, 27, 43, 58]
        .map(
          (tx) =>
            `<rect x="${tx}" y="1.6" width="6.5" height="2.2" rx="0.7" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="0.7"/>`,
        )
        .join('');
      const bores = [21.5, 54.5]
        .map(
          (cx) =>
            `<circle cx="${cx}" cy="20.8" r="9.6" fill="#131318" stroke="#2e2e38" stroke-width="1.1"/>` +
            `<circle cx="${cx}" cy="20.8" r="6.8" fill="#070709" stroke="#22222a" stroke-width="0.8"/>` +
            `<circle cx="${cx}" cy="20.8" r="4.2" fill="url(#${u}-ceramic)" stroke="#3f3f46" stroke-width="0.65"/>` +
            `<circle cx="${cx}" cy="20.8" r="1.65" fill="${connected ? '#19A9B8' : '#18181b'}"/>` +
            `<circle cx="${(cx - 1.1).toFixed(1)}" cy="19.6" r="0.65" fill="#ffffff" fill-opacity="0.65"/>`,
        )
        .join('');
      return (
        `<g>` +
        `<rect x="2" y="3" width="72" height="38" rx="3" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        tabs +
        `<rect x="6.5" y="7.5" width="63" height="29" rx="2" fill="url(#${u}-bore)" stroke="#09090b" stroke-width="1.1"/>` +
        `<rect x="36.6" y="8.2" width="2.8" height="24.5" rx="0.8" fill="url(#${u}-metal)"/>` +
        bores +
        `<rect x="15" y="33.2" width="46" height="2.4" rx="1.1" fill="url(#${u}-metal)" stroke="#09090b" stroke-width="0.6"/>` +
        `</g>`
      );
    }

    case 'qsfp28': {
      const fins = [8, 17.5, 27, 36.5, 46, 55.5, 65, 74.5, 84]
        .map(
          (fx) =>
            `<rect x="${fx}" y="2" width="4" height="6.5" rx="0.9" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="0.8"/>`,
        )
        .join('');
      const pins = [18.5, 77.5]
        .map(
          (gx) =>
            `<circle cx="${gx}" cy="23.8" r="2.4" fill="url(#${u}-ceramic)" stroke="#27272a" stroke-width="0.6"/>` +
            `<circle cx="${(gx - 0.6).toFixed(1)}" cy="23.2" r="0.6" fill="#ffffff"/>`,
        )
        .join('');
      const lanes = [26.5, 39.2, 51.9, 64.6]
        .map(
          (lx) =>
            `<rect x="${lx}" y="18.8" width="8.8" height="10" rx="1.4" fill="#070709" stroke="#3f3f4a" stroke-width="0.8"/>` +
            `<circle cx="${(lx + 4.4).toFixed(1)}" cy="23.8" r="2.2" fill="${connected ? '#19A9B8' : '#27272a'}"/>` +
            `<circle cx="${(lx + 3.8).toFixed(1)}" cy="23.1" r="0.65" fill="#ffffff" fill-opacity="${connected ? '0.65' : '0.2'}"/>`,
        )
        .join('');
      return (
        `<g>` +
        fins +
        `<rect x="2" y="8" width="92" height="33" rx="3" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        `<rect x="7" y="12.2" width="82" height="24.6" rx="2" fill="url(#${u}-bore)" stroke="#09090b" stroke-width="1.1"/>` +
        `<rect x="13" y="16.2" width="70" height="15.2" rx="2" fill="#191920" stroke="#363642" stroke-width="0.95"/>` +
        pins +
        lanes +
        `<rect x="22" y="34" width="52" height="2" rx="1" fill="url(#${u}-metal)"/>` +
        `</g>`
      );
    }

    case 'pon':
      return (
        `<g>` +
        `<rect x="4" y="2.5" width="56" height="39" rx="3" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        `<path d="M26 4.5H38V8.5H50.5V37.5H13.5V8.5H26V4.5Z" fill="url(#${u}-bore)" stroke="#4cbc64" stroke-opacity="${connected ? '0.85' : '0.45'}" stroke-width="1.35" stroke-linejoin="round"/>` +
        `<circle cx="32" cy="23.2" r="11.2" fill="#111613" stroke="#273a2d" stroke-width="1.1"/>` +
        `<circle cx="32" cy="23.2" r="8.2" fill="#060807" stroke="#1e2b22" stroke-width="0.8"/>` +
        `<circle cx="32" cy="23.2" r="5.2" fill="url(#${u}-ceramic)" stroke="#3f3f46" stroke-width="0.7"/>` +
        `<circle cx="32" cy="23.2" r="2" fill="${connected ? '#4cbc64' : '#18181b'}"/>` +
        `<circle cx="30.8" cy="21.9" r="0.75" fill="#ffffff" fill-opacity="0.7"/>` +
        `</g>`
      );

    case 'console': {
      const pins = [0, 1, 2, 3, 4, 5, 6, 7]
        .map((i) => `<rect x="${(17.1 + i * 4.1).toFixed(2)}" y="25.2" width="1.45" height="12.4" rx="0.65" fill="url(#${u}-gold)"/>`)
        .join('');
      return (
        `<g>` +
        `<rect x="2" y="2" width="60" height="40" rx="3" fill="url(#${u}-metal)" stroke="#19A9B8" stroke-opacity="0.8" stroke-width="1.35"/>` +
        `<rect x="3.6" y="3.6" width="56.8" height="36.8" rx="2" fill="none" stroke="#19A9B8" stroke-opacity="0.32" stroke-width="1.2"/>` +
        smdLedSvg(6, 5.4, 9.2, 4.5, leftLed) +
        `<path d="M49.5 6.2L52 7.8L49.5 9.4M53.3 9.4H56.8" fill="none" stroke="#19A9B8" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M25 5.4H39V9.8H44.5V14.2H54.5V38.5H9.5V14.2H19.5V9.8H25V5.4Z" fill="url(#${u}-bore)" stroke="#09090b" stroke-width="1.1" stroke-linejoin="round"/>` +
        `<path d="M9.5 38.5L14.5 33.2H49.5L54.5 38.5Z" fill="url(#${u}-wall)"/>` +
        pins +
        `</g>`
      );
    }

    case 'usb-c': {
      const pins = [17.5, 20.7, 23.9, 27.1, 30.3, 33.5, 36.7, 39.9]
        .map(
          (px) =>
            `<rect x="${px}" y="19.1" width="1.5" height="1.2" rx="0.3" fill="url(#${u}-gold)"/>` +
            `<rect x="${px}" y="23.7" width="1.5" height="1.2" rx="0.3" fill="url(#${u}-gold)"/>`,
        )
        .join('');
      return (
        `<g>` +
        `<rect x="2.5" y="3" width="53" height="38" rx="3" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        `<rect x="6.5" y="12" width="45" height="20" rx="10" fill="color-mix(in srgb, var(--ink) 14%, var(--line))" stroke="${HW_PORT_STROKE}" stroke-width="1.1"/>` +
        `<rect x="9" y="14.4" width="40" height="15.2" rx="7.6" fill="url(#${u}-bore)" stroke="#09090b" stroke-width="0.9"/>` +
        `<rect x="15" y="20.2" width="28" height="3.6" rx="1.4" fill="#d4d4d8" stroke="#3f3f46" stroke-width="0.6"/>` +
        pins +
        `</g>`
      );
    }

    case 'serial': {
      const standoffs = [10.5, 67.5]
        .map(
          (hx) =>
            `<polygon points="${hexPoints(hx, 22, 5.4, Math.PI / 6)}" fill="color-mix(in srgb, var(--ink) 14%, var(--line))" stroke="${HW_PORT_STROKE}" stroke-width="0.95"/>` +
            `<circle cx="${hx}" cy="22" r="2.1" fill="#09090b" stroke="#3f3f46" stroke-width="0.7"/>`,
        )
        .join('');
      const topPins = [26.6, 32.8, 39, 45.2, 51.4]
        .map(
          (px) =>
            `<circle cx="${px}" cy="18.2" r="2.05" fill="url(#${u}-gold)" stroke="#451a03" stroke-width="0.55"/>` +
            `<circle cx="${(px - 0.55).toFixed(2)}" cy="17.6" r="0.55" fill="#fef3c7"/>`,
        )
        .join('');
      const botPins = [29.7, 35.9, 42.1, 48.3]
        .map(
          (px) =>
            `<circle cx="${px}" cy="25.4" r="2.05" fill="url(#${u}-gold)" stroke="#451a03" stroke-width="0.55"/>` +
            `<circle cx="${(px - 0.55).toFixed(2)}" cy="24.8" r="0.55" fill="#fef3c7"/>`,
        )
        .join('');
      return (
        `<g>` +
        `<rect x="2" y="4" width="74" height="36" rx="3" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        standoffs +
        `<path d="M21.5 9.5H56.5C59 9.5 60.8 11.7 60.2 14.2L57.5 29.8C57.1 32.1 55.2 33.8 52.8 33.8H25.2C22.8 33.8 20.9 32.1 20.5 29.8L17.8 14.2C17.2 11.7 19 9.5 21.5 9.5Z" fill="color-mix(in srgb, var(--ink) 14%, var(--line))" stroke="${HW_PORT_STROKE}" stroke-width="1.1"/>` +
        `<path d="M23.4 12.2H54.6C56.4 12.2 57.7 13.8 57.3 15.6L55.1 28.4C54.8 30.1 53.3 31.3 51.6 31.3H26.4C24.7 31.3 23.2 30.1 22.9 28.4L20.7 15.6C20.3 13.8 21.6 12.2 23.4 12.2Z" fill="url(#${u}-bore)" stroke="#09090b" stroke-width="0.95"/>` +
        topPins +
        botPins +
        `</g>`
      );
    }

    case 'power': {
      const blades = [
        { x: 32.1, y: 12.2, h: 9.8 },
        { x: 19.6, y: 21.8, h: 9.6 },
        { x: 44.6, y: 21.8, h: 9.6 },
      ]
        .map(
          (b) =>
            `<rect x="${(b.x - 1).toFixed(1)}" y="${(b.y - 0.8).toFixed(1)}" width="5.8" height="${(b.h + 1.6).toFixed(1)}" rx="1" fill="#040405"/>` +
            `<rect x="${b.x}" y="${b.y}" width="3.8" height="${b.h}" rx="0.8" fill="url(#${u}-gold)" stroke="#78350f" stroke-width="0.55"/>` +
            `<rect x="${(b.x + 0.7).toFixed(1)}" y="${(b.y + 0.8).toFixed(1)}" width="1.1" height="${(b.h - 1.6).toFixed(1)}" rx="0.4" fill="#fef3c7" fill-opacity="0.6"/>`,
        )
        .join('');
      return (
        `<g>` +
        `<rect x="2.5" y="2.5" width="63" height="39" rx="3.5" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        `<path d="M19.5 7H48.5L58.5 17V36.5H9.5V17L19.5 7Z" fill="url(#${u}-bore)" stroke="#09090b" stroke-width="1.25" stroke-linejoin="round"/>` +
        `<path d="M21.5 10.5H46.5L54.2 18.2V33H13.8V18.2L21.5 10.5Z" fill="#08080a" stroke="#26262e" stroke-width="0.8" stroke-linejoin="round"/>` +
        blades +
        `</g>`
      );
    }

    case 'wireless':
      return (
        `<g>` +
        `<rect x="4" y="2.5" width="56" height="39" rx="3" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
        `<circle cx="32" cy="22" r="16.5" fill="#141418" stroke="#2c2c34" stroke-width="0.9"/>` +
        `<polygon points="${hexPoints(32, 22, 15.2)}" fill="url(#${u}-gold)" stroke="#78350f" stroke-width="1"/>` +
        `<circle cx="32" cy="22" r="10.6" fill="url(#${u}-gold)" stroke="#451a03" stroke-width="1"/>` +
        `<circle cx="32" cy="22" r="7.4" fill="url(#${u}-ceramic)" stroke="#52525b" stroke-width="0.7"/>` +
        `<circle cx="32" cy="22" r="3.1" fill="#18181b" stroke="#78350f" stroke-width="0.6"/>` +
        `<circle cx="32" cy="22" r="1.9" fill="url(#${u}-gold)"/>` +
        `<circle cx="31.3" cy="21.3" r="0.65" fill="#fef3c7"/>` +
        `</g>`
      );

    case 'virtual': {
      const strokeHex = connected ? (opts.signalColor ?? '#19A9B8') : '#737373';
      const endpoints = [15.5, 48.5]
        .map(
          (cx) =>
            `<circle cx="${cx}" cy="22" r="5.8" fill="#12161b" stroke="${esc(strokeHex)}" stroke-opacity="${connected ? '0.9' : '0.45'}" stroke-width="1.35"/>` +
            `<circle cx="${cx}" cy="22" r="2.2" fill="${esc(strokeHex)}" fill-opacity="${connected ? '0.95' : '0.4'}"/>`,
        )
        .join('');
      return (
        `<g>` +
        `<rect x="3.5" y="3.5" width="57" height="37" rx="3" fill="url(#${u}-bore)" stroke="${esc(strokeHex)}" stroke-opacity="${connected ? '0.7' : '0.35'}" stroke-width="1.2" stroke-dasharray="3.5 2.5"/>` +
        `<line x1="21" y1="19.5" x2="43" y2="19.5" stroke="${esc(strokeHex)}" stroke-opacity="${connected ? '0.85' : '0.4'}" stroke-width="1.35" stroke-dasharray="2.5 2"/>` +
        `<line x1="21" y1="24.5" x2="43" y2="24.5" stroke="${esc(strokeHex)}" stroke-opacity="${connected ? '0.85' : '0.4'}" stroke-width="1.35" stroke-dasharray="2.5 2"/>` +
        endpoints +
        `</g>`
      );
    }
  }
}

export interface ResolvedDiagramPort {
  /** Port identifier (`"1"`, `"port1"`, `"sfp3"`, `"igc0"`, `"wg0"`). */
  port: string;
  /** Physical/logical CAD connector media (`"rj45"`, `"sfp+"`, `"qsfp28"`, `"pon"`, `"console"`, `"power"`, `"virtual"`, etc.). */
  media: PortCadMedia;
  /** Human-readable media label (`"RJ45"`, `"SFP+"`, `"QSFP28"`, `"PON"`). */
  mediaLabel: string;
  /** Whether a link is patched to this port. */
  connected: boolean;
  /** Operational status (`"up"`, `"degraded"`, `"down"`, `"planned"`). */
  status: string;
  /** Connected peer device ID (if patched). */
  peerId?: string;
  /** Connected peer display name. */
  peerName?: string;
  /** Connected peer interface/port name. */
  peerPort?: string;
  /** Owning link ID (for live canvas edge highlighting & selection). */
  linkId?: string;
  /** Declared line rate (`"2.5G"`, `"10G"`, `"100G"`). */
  speed?: string;
  /** Logical link mode (`"access"`, `"trunk"`, `"routed"`, `"tunnel"`, etc.). */
  mode?: string;
  /** Declared link kind (`"copper"`, `"fiber"`, `"dac"`, etc.). */
  kind?: string;
  /** VLAN expression (`"10"`, `"10,20,30"`). */
  vlans?: string;
  /** Native untagged VLAN on trunk. */
  nativeVlan?: number;
  /** LACP bundle ID (`"bond0"`, `"po1"`). */
  lag?: string;
  /** Routing or tunnel protocol badge (`"ospf"`, `"wireguard"`, `"ebgp"`). */
  protocol?: string;
  /** PoE capability/delivery (`"poe"`, `"af"`, `"at"`, `"bt"`). */
  poe?: PoeMode;
  /** Interface IP/CIDR from `devices[].interfaces`. */
  ip?: string;
  /** Interface description from `devices[].interfaces`. */
  description?: string;
  /** Pre-attentive VLAN / mode color pips (`1..5` hex colors). */
  pips: string[];
}

/** Render a standalone HTML `<svg>` Port Cassette (matching `@marrow/ui` `<PortCassette labelPosition="none" />`). */
export function renderPortCassetteSvg(
  port: ResolvedDiagramPort,
  opts: { uid?: string; scale?: number; selected?: boolean; includeDefs?: boolean } = {},
): string {
  const uid = opts.uid ?? 'm-hw';
  const spec = PORT_CAD_SPECS[port.media];
  const slotW = spec.viewW + 8;
  const totalH = spec.viewH + 6;
  const scale = opts.scale ?? 0.52;
  const w = Math.round(slotW * scale);
  const h = Math.round(totalH * scale);
  const segs = port.connected ? port.pips.slice(0, 5) : [];
  const barW = slotW - 6;
  const gap = segs.length > 1 ? 1 : 0;
  const segW = segs.length > 0 ? (barW - gap * (segs.length - 1)) / segs.length : 0;

  const segRects = segs
    .map(
      (c, i) =>
        `<rect x="${(i * (segW + gap)).toFixed(2)}" y="0" width="${Math.max(1, segW).toFixed(2)}" height="3" rx="0.7" fill="${esc(c)}"/>`,
    )
    .join('');

  const borderStroke = opts.selected
    ? '#19A9B8'
    : spec.dashed
      ? '#19A9B8'
      : HW_PORT_STROKE;

  return (
    `<svg width="${w}" height="${h}" viewBox="0 0 ${slotW} ${totalH}" class="m-port-svg" aria-hidden="true">` +
    (opts.includeDefs ? `<defs>${hardwareDefsSvg(uid)}</defs>` : '') +
    `<rect x="0.75" y="0.75" width="${slotW - 1.5}" height="${totalH - 1.5}" rx="4.5" fill="url(#${esc(uid)}-chassis)" stroke="${borderStroke}"${
      spec.dashed ? ' stroke-dasharray="4 2.5"' : ''
    } stroke-width="${opts.selected ? '1.6' : '1.2'}"/>` +
    `<g transform="translate(4, 1)" style="opacity:${port.connected ? '1' : '0.62'}">` +
    renderPortInsertSvg(port.media, {
      uid,
      connected: port.connected,
      status: port.status,
      ...(port.poe !== undefined ? { poe: port.poe } : {}),
      ...(port.pips[0] !== undefined ? { signalColor: port.pips[0] } : {}),
    }) +
    `</g>` +
    `<g transform="translate(3, ${spec.viewH + 1.4})">` +
    `<rect x="0" y="0" width="${barW}" height="3" rx="0.9" fill="#121216"/>` +
    segRects +
    `</g>` +
    `</svg>`
  );
}

/**
 * Pure SVG `<g>` port cassette (zero nested `<svg>`) for rendering directly inside
 * the world-space `.m-camera` expanded `<DeviceNode />` deck on the live diagram stage.
 */
export function renderPortCassetteGroupSvg(
  port: ResolvedDiagramPort,
  x: number,
  y: number,
  opts: { uid?: string; scale?: number; selected?: boolean } = {},
): { markup: string; width: number; height: number } {
  const uid = opts.uid ?? 'm-hw';
  const spec = PORT_CAD_SPECS[port.media];
  const slotW = spec.viewW + 8;
  const totalH = spec.viewH + 6;
  const scale = opts.scale ?? 0.52;
  const segs = port.connected ? port.pips.slice(0, 5) : [];
  const barW = slotW - 6;
  const gap = segs.length > 1 ? 1 : 0;
  const segW = segs.length > 0 ? (barW - gap * (segs.length - 1)) / segs.length : 0;

  const segRects = segs
    .map(
      (c, i) =>
        `<rect x="${(i * (segW + gap)).toFixed(2)}" y="0" width="${Math.max(1, segW).toFixed(2)}" height="3" rx="0.7" fill="${esc(c)}"/>`,
    )
    .join('');

  const borderStroke = opts.selected
    ? '#19A9B8'
    : spec.dashed
      ? '#19A9B8'
      : HW_PORT_STROKE;

  const markup =
    `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})">` +
    `<rect x="0.75" y="0.75" width="${slotW - 1.5}" height="${totalH - 1.5}" rx="4.5" fill="url(#${esc(uid)}-chassis)" stroke="${borderStroke}"${
      spec.dashed ? ' stroke-dasharray="4 2.5"' : ''
    } stroke-width="${opts.selected ? '1.8' : '1.2'}"/>` +
    `<g transform="translate(4, 1)" style="opacity:${port.connected ? '1' : '0.62'}">` +
    renderPortInsertSvg(port.media, {
      uid,
      connected: port.connected,
      status: port.status,
      ...(port.poe !== undefined ? { poe: port.poe } : {}),
      ...(port.pips[0] !== undefined ? { signalColor: port.pips[0] } : {}),
    }) +
    `</g>` +
    `<g transform="translate(3, ${spec.viewH + 1.4})">` +
    `<rect x="0" y="0" width="${barW}" height="3" rx="0.9" fill="#121216"/>` +
    segRects +
    `</g>` +
    `</g>`;

  return {
    markup,
    width: Math.round(slotW * scale * 10) / 10,
    height: Math.round(totalH * scale * 10) / 10,
  };
}

/** Deterministic locale-independent natural interface comparator (`1 < 2 < 10`, `sfp1 < sfp2 < sfp12`). */
export function comparePortNames(a: string, b: string): number {
  const aNumOnly = /^\d+$/.test(a);
  const bNumOnly = /^\d+$/.test(b);
  if (aNumOnly && !bNumOnly) return -1;
  if (!aNumOnly && bNumOnly) return 1;
  if (aNumOnly && bNumOnly) return Number(a) - Number(b);

  const tokRe = /(\d+|\D+)/g;
  const ta = a.toLowerCase().match(tokRe) ?? [a];
  const tb = b.toLowerCase().match(tokRe) ?? [b];
  const len = Math.min(ta.length, tb.length);
  for (let i = 0; i < len; i++) {
    const ca = ta[i]!;
    const cb = tb[i]!;
    if (ca === cb) continue;
    const na = /^\d+$/.test(ca);
    const nb = /^\d+$/.test(cb);
    if (na && nb) {
      const diff = Number(ca) - Number(cb);
      if (diff !== 0) return diff;
    }
    return ca < cb ? -1 : 1;
  }
  if (ta.length !== tb.length) return ta.length - tb.length;
  return a < b ? -1 : a > b ? 1 : 0;
}

export function inferPortMedia(
  portName: string,
  link?: {
    kind?: LinkKind | string;
    speed?: LinkSpeed | string;
    mode?: LinkMode | string;
    encap?: string;
  },
): PortCadMedia {
  const p = portName.trim();
  const kind = link?.kind;
  const speed = link?.speed;
  const isHighSpeed = speed === '40G' || speed === '100G' || speed === '400G';

  if (kind === 'power') return 'power';
  if (kind === 'console') return 'console';
  if (kind === 'serial') return 'serial';
  if (kind === 'wireless') return 'wireless';
  if (kind === 'virtual' || link?.mode === 'tunnel' || Boolean(link?.encap)) return 'virtual';
  if (kind === 'fiber' || kind === 'dac') {
    if (isHighSpeed || /^qsfp/i.test(p)) return 'qsfp28';
    if (/^(?:pon|gpon|xgs)/i.test(p)) return 'pon';
    return 'sfp+';
  }
  if (kind === 'wan') {
    if (/^(?:pon|gpon|xgs)/i.test(p)) return 'pon';
    if (/^sfp/i.test(p)) return 'sfp+';
    return 'rj45';
  }

  // Fallback for links omitting `kind:` or standalone `devices[].interfaces` entries
  if (/^(?:wg\d|tun\d|vti\d|vxlan|tailscale|lo\d*$|vlan\d|br\d|vmbr)/i.test(p)) return 'virtual';
  if (/^qsfp/i.test(p) || isHighSpeed) return 'qsfp28';
  if (/^(?:sfp|xe-|ten)/i.test(p)) return 'sfp+';
  if (/^(?:pon|gpon|xgs)/i.test(p)) return 'pon';
  if (/^(?:con|console|tty)/i.test(p)) return 'console';
  if (/^usb/i.test(p)) return 'usb-c';
  if (/^(?:rs232|db9|serial|com\d)/i.test(p)) return 'serial';
  if (/^(?:psu|pwr|out\d|inlet|c13|c14)/i.test(p)) return 'power';
  if (/^(?:wlan|wifi|radio|mimo)/i.test(p)) return 'wireless';
  return 'rj45';
}

function parseVlanList(raw: string | undefined): number[] {
  if (!raw) return [];
  const out: number[] = [];
  for (const seg of raw.split(',')) {
    const s = seg.trim();
    if (/^\d+$/.test(s)) {
      out.push(Number(s));
    } else {
      const m = /^(\d+)\s*-\s*(\d+)$/.exec(s);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        for (let v = a; v <= Math.min(b, a + 4); v++) out.push(v);
      }
    }
  }
  return out;
}

export interface PortResolutionLinkInput {
  id: string;
  from: { device: string; port?: string };
  to: { device: string; port?: string };
  kind?: LinkKind | string;
  speed?: LinkSpeed | string;
  lag?: string;
  mode?: LinkMode | string;
  vlans?: string;
  nativeVlan?: number;
  encap?: string;
  protocol?: string;
  network?: string;
  color?: string;
  poe?: PoeMode;
  status: string;
}

/**
 * Synthesize all assigned & declared ports for a device from `links` + `device.interfaces`,
 * sorted deterministically in natural port order with resolved CAD media and VLAN pips.
 */
export function resolveDevicePorts(
  device: { id: string; status?: DeviceStatus | string; interfaces?: readonly DeviceInterface[] },
  deviceLinks: readonly PortResolutionLinkInput[],
  networks: readonly NetworkDef[] | undefined,
  deviceNameOf: (id: string) => string,
): ResolvedDiagramPort[] {
  const netByVlan = new Map<number, NetworkDef>();
  const netById = new Map<string, NetworkDef>();
  for (const n of networks ?? []) {
    netById.set(n.id, n);
    if (n.vlan !== undefined) netByVlan.set(n.vlan, n);
  }

  const itfByName = new Map<string, DeviceInterface>();
  for (const itf of device.interfaces ?? []) {
    itfByName.set(itf.name, itf);
  }

  const usedItfNames = new Set<string>();
  const ports: ResolvedDiagramPort[] = [];
  let unlabelledIdx = 1;

  for (const link of deviceLinks) {
    const isFrom = link.from.device === device.id;
    const mine = isFrom ? link.from : link.to;
    const other = isFrom ? link.to : link.from;
    const portName = mine.port ?? `#${unlabelledIdx++}`;
    const matchedItf = mine.port ? itfByName.get(mine.port) : undefined;
    if (mine.port && matchedItf) usedItfNames.add(mine.port);

    const media = inferPortMedia(portName, link);
    const vlanNums = parseVlanList(link.vlans);
    if (vlanNums.length === 0 && matchedItf?.vlan !== undefined) {
      vlanNums.push(matchedItf.vlan);
    }

    const pips: string[] = [];
    for (const v of vlanNums.slice(0, 5)) {
      const netColor = netByVlan.get(v)?.color;
      pips.push(netColor ?? link.color ?? '#58a9e9');
    }
    if (pips.length === 0) {
      if (link.network && netById.get(link.network)?.color) {
        pips.push(netById.get(link.network)!.color);
      } else if (link.color) {
        pips.push(link.color);
      } else if (link.kind === 'power') {
        pips.push('#f2af54');
      } else if (link.mode === 'routed' || link.mode === 'tunnel' || link.encap || link.protocol) {
        pips.push('#19A9B8');
      } else {
        pips.push('#58a9e9');
      }
    }

    const entry: ResolvedDiagramPort = {
      port: portName,
      media,
      mediaLabel: PORT_CAD_SPECS[media].label,
      connected: true,
      status: link.status || 'up',
      peerId: other.device,
      peerName: deviceNameOf(other.device),
      linkId: link.id,
      pips,
    };
    if (other.port !== undefined) entry.peerPort = other.port;
    if (link.speed !== undefined) entry.speed = String(link.speed);
    if (link.mode !== undefined) entry.mode = String(link.mode);
    if (link.kind !== undefined) entry.kind = String(link.kind);
    if (link.vlans !== undefined) entry.vlans = link.vlans;
    else if (matchedItf?.vlan !== undefined) entry.vlans = String(matchedItf.vlan);
    if (link.nativeVlan !== undefined) entry.nativeVlan = link.nativeVlan;
    if (link.lag !== undefined) entry.lag = link.lag;
    if (link.protocol !== undefined) entry.protocol = link.protocol;
    else if (link.encap !== undefined) entry.protocol = link.encap;
    if (link.poe !== undefined) entry.poe = link.poe;
    if (matchedItf?.ip !== undefined) entry.ip = matchedItf.ip;
    if (matchedItf?.description !== undefined) entry.description = matchedItf.description;
    ports.push(entry);
  }

  // Include declared unpatched interfaces from `devices[].interfaces`
  for (const itf of device.interfaces ?? []) {
    if (usedItfNames.has(itf.name)) continue;
    const media = inferPortMedia(itf.name);
    const pips: string[] = [];
    if (itf.vlan !== undefined) {
      pips.push(netByVlan.get(itf.vlan)?.color ?? '#58a9e9');
    }
    const entry: ResolvedDiagramPort = {
      port: itf.name,
      media,
      mediaLabel: PORT_CAD_SPECS[media].label,
      connected: false,
      status: device.status ?? 'up',
      pips,
    };
    if (itf.vlan !== undefined) entry.vlans = String(itf.vlan);
    if (itf.ip !== undefined) entry.ip = itf.ip;
    if (itf.description !== undefined) entry.description = itf.description;
    ports.push(entry);
  }

  ports.sort((a, b) => comparePortNames(a.port, b.port));
  return ports;
}
