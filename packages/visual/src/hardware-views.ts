/**
 * Extensible pure-SVG Fixed Wiring Diagram & Device Hardware Renderer for the
 * Marrow Inspector.
 *
 * Composes a deterministic, non-moving schematic inside the Inspector:
 *   1. Top: Clicked device hardware faceplate (`ports`, `patch-panel`, `switch`,
 *      `firewall`, `router`, `server`, `nas`, `pdu`, `ups`, `access-point`, `ont`)
 *      with exact CAD port anchor coordinates `(x, y)`.
 *   2. Middle: Real physical cable drop-lines styled by each link's defined cable
 *      type (`fiber` duplex aqua, `dac` shielded twinax, `copper`/`wan` Cat6A + RJ45,
 *      `lag` multi-strand LACP collar, `tunnel`/`wireless` dashed, `power` amber),
 *      each carrying a crisp spec sleeve (`10G · DAC`, `2.5G · PoE++`, `VLAN 10,20`)
 *      and clickable (`data-link-id`) to inspect that cable.
 *   3. Bottom: Connected peer device cards (`data-goto`) showing peer port chip,
 *      device icon, status dot, hostname, and management IP / role.
 */
import type { DeviceHardware, DeviceHardwareKind } from '@marrow/model';
import { cssSafe, escapeHtml as esc } from './escape.js';
import { poeLabel } from './spec.js';
import {
  HW_PORT_BEVEL,
  HW_PORT_STROKE,
  HW_PORT_STROKE_SUBTLE,
  PORT_CAD_SPECS,
  PORT_SIGNAL_HEX,
  renderPortInsertSvg,
  type ResolvedDiagramPort,
} from './ports.js';

export interface DeviceHardwareViewInput {
  id: string;
  name: string;
  icon?: string;
  role?: string;
  mgmtIp?: string;
  status?: string;
  hardware?: DeviceHardware;
}

export interface InspectorPeerInfo {
  id: string;
  name: string;
  icon?: string;
  status?: string;
  mgmtIp?: string;
  role?: string;
}

export interface InspectorLinkMeta {
  lag?: string;
  encap?: string;
  color?: string;
}

export interface HardwareDiagramOptions {
  peerOf?: (peerId: string) => InspectorPeerInfo | undefined;
  linkMetaOf?: (linkId: string) => InspectorLinkMeta | undefined;
}

export interface RenderedHardwareView {
  kind: DeviceHardwareKind;
  kindLabel: string;
  mode: 'ports' | 'svg';
  /** Unified fixed schematic SVG markup (interactive `[data-port-idx]`, `[data-link-id]`, `[data-goto]`). */
  markup: string;
}

interface TopHardwareBlock {
  viewW: number;
  viewH: number;
  innerSvg: string;
  /** Exact bottom exit anchor `(x, y)` in top-block coordinates for each port index. */
  anchors: Map<number, { x: number; y: number }>;
}

const KIND_LABELS: Record<DeviceHardwareKind, string> = {
  ports: 'Ports',
  'patch-panel': 'Patch Panel',
  'front-panel': 'Front Panel',
  switch: 'Switch',
  firewall: 'Firewall',
  router: 'Router',
  server: 'Server',
  nas: 'NAS',
  pdu: 'Rack PDU',
  ups: 'UPS',
  'access-point': 'Access Point',
  ont: 'ONT / Modem',
};

function clipText(s: string, max: number): string {
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function eiaEarSvg(uid: string, x: number, h: number): string {
  const u = esc(uid);
  const cx = x + 22;
  const holes = [14, h / 2, h - 14];
  return (
    `<g>` +
    `<rect x="${x}" y="2" width="44" height="${h - 4}" rx="3.5" fill="url(#${u}-metal)" stroke="${HW_PORT_STROKE}" stroke-width="1.2"/>` +
    `<line x1="${x + 2.5}" y1="3.4" x2="${x + 41.5}" y2="3.4" stroke="${HW_PORT_BEVEL}" stroke-width="1"/>` +
    holes
      .map(
        (hy, idx) =>
          `<rect x="${cx - 8.5}" y="${(hy - 4).toFixed(1)}" width="17" height="8" rx="4" fill="var(--bg)" stroke="#09090b" stroke-opacity="0.7" stroke-width="0.9"/>` +
          (idx !== 1
            ? `<circle cx="${cx}" cy="${hy.toFixed(1)}" r="5" fill="#1f1f25" stroke="#09090b" stroke-width="0.8"/>` +
              `<path d="M${cx - 1.5} ${hy.toFixed(1)}H${cx + 1.5}M${cx} ${(hy - 1.5).toFixed(1)}V${(hy + 1.5).toFixed(1)}" stroke="#09090b" stroke-width="1" stroke-linecap="round"/>`
            : ''),
      )
      .join('') +
    `</g>`
  );
}

/** 1. Default Anodized `<DeviceNode />` Ports Chassis (aligned 1:1 with vertical peer columns) */
function buildPortsTopBlock(
  device: DeviceHardwareViewInput,
  ports: readonly ResolvedDiagramPort[],
  uid: string,
  colPitch: number,
): TopHardwareBlock {
  const count = Math.max(1, ports.length);
  const padX = 16;
  const viewW = Math.max(304, count * colPitch + padX * 2);
  const viewH = 98;
  const statusHex = PORT_SIGNAL_HEX[device.status ?? 'up'] ?? '#4cbc64';
  const startX = (viewW - count * colPitch) / 2;
  const anchors = new Map<number, { x: number; y: number }>();

  const slotW = Math.min(72, colPitch - 14);
  const slotH = 54;
  const slotY = 34;

  const portNodes = ports
    .map((p, idx) => {
      const cx = startX + idx * colPitch + colPitch / 2;
      const sx = cx - slotW / 2;
      const spec = PORT_CAD_SPECS[p.media];
      const sc = Math.min((slotW - 10) / spec.viewW, 30 / spec.viewH);
      const ox = (slotW - spec.viewW * sc) / 2;
      const color = p.pips[0] ?? '#58a9e9';
      anchors.set(idx, { x: cx, y: viewH - 2 });
      return (
        `<g class="m-hw-slot${idx === 0 ? ' is-active' : ''}" role="button" tabindex="0" data-port-idx="${idx}" transform="translate(${sx.toFixed(1)}, ${slotY})">` +
        `<title>${esc(p.port)}${p.peerName ? ` → ${esc(p.peerName)}` : ''}</title>` +
        `<rect x="0" y="0" width="${slotW}" height="${slotH}" rx="5" fill="#0d0d11" stroke="${HW_PORT_STROKE_SUBTLE}" stroke-width="1"/>` +
        `<text x="${(slotW / 2).toFixed(1)}" y="11" text-anchor="middle" fill="var(--ink)" font-size="8.2" font-weight="600" font-family="var(--font-mono)">${esc(
          clipText(p.port, 10),
        )}</text>` +
        `<g transform="translate(${ox.toFixed(1)}, 16) scale(${sc.toFixed(3)})">` +
        renderPortInsertSvg(p.media, {
          uid,
          connected: p.connected,
          status: p.status,
          ...(p.poe !== undefined ? { poe: p.poe } : {}),
          signalColor: color,
        }) +
        `</g>` +
        `<rect x="6" y="${slotH - 4}" width="${slotW - 12}" height="2.4" rx="1" fill="${esc(color)}"/>` +
        `<rect class="m-hw-slot-ring" x="0.5" y="0.5" width="${slotW - 1}" height="${slotH - 1}" rx="5" fill="none" stroke-width="1.5"/>` +
        `</g>`
      );
    })
    .join('');

  const iconSvg = device.icon
    ? `<use href="#ic-${cssSafe(device.icon)}" x="12" y="7" width="18" height="18"/>`
    : '';
  const titleX = device.icon ? 36 : 12;

  const innerSvg =
    `<rect x="1" y="1" width="${viewW - 2}" height="${viewH - 2}" rx="8" fill="url(#${esc(uid)}-chassis)" stroke="${HW_PORT_STROKE}" stroke-width="1.25"/>` +
    `<line x1="8" y1="2.3" x2="${viewW - 8}" y2="2.3" stroke="${HW_PORT_BEVEL}" stroke-width="1"/>` +
    iconSvg +
    `<text x="${titleX}" y="19.5" fill="var(--ink)" font-size="10.5" font-weight="600" font-family="var(--font-sans)">${esc(
      clipText(device.name, 26),
    )}</text>` +
    `<circle cx="${viewW - 16}" cy="16" r="3.2" fill="${esc(statusHex)}"/>` +
    (device.mgmtIp
      ? `<text x="${viewW - 26}" y="19.2" text-anchor="end" fill="var(--ink-dim)" font-size="8.5" font-family="var(--font-mono)">${esc(device.mgmtIp)}</text>`
      : '') +
    `<line x1="10" y1="29" x2="${viewW - 10}" y2="29" stroke="${HW_PORT_STROKE_SUBTLE}" stroke-width="0.9"/>` +
    portNodes;

  return { viewW, viewH, innerSvg, anchors };
}

/** 2. EIA-310 Keystone `<PatchPanel />` Top Block (12 / 24 / 48 slots) */
function buildPatchPanelTopBlock(
  device: DeviceHardwareViewInput,
  ports: readonly ResolvedDiagramPort[],
  uid: string,
): TopHardwareBlock {
  const hw = device.hardware;
  const rawSlots = hw?.slots ?? (ports.length <= 12 ? 12 : ports.length <= 24 ? 24 : 48);
  const slots = rawSlots <= 12 ? 12 : rawSlots <= 24 ? 24 : 48;
  const is10 = slots === 12 || hw?.formFactor === 'rack-10in';
  const rows = slots === 48 ? 2 : 1;
  const colsPerRow = is10 ? 12 : 24;
  const banks = colsPerRow / 6;
  const earW = 44;
  const bodyW = is10 ? 512 : 980;
  const totalW = earW * 2 + bodyW;
  const panelH = rows === 2 ? 168 : 92;

  const slotW = is10 ? 33 : 35;
  const ribW = 1.5;
  const bankGap = 9;
  const bankW = 6 * slotW + 5 * ribW;
  const allBanksW = banks * bankW + (banks - 1) * bankGap;
  const leftPad = Math.max(54, Math.floor((bodyW - allBanksW) / 2) + 12);
  const rowH = 54;
  const rowGap = 18;
  const startY = Math.round((panelH - (rows === 2 ? rowH * 2 + rowGap : rowH)) / 2);

  const slotMap = new Map<number, { port: ResolvedDiagramPort; idx: number }>();
  const overflow: Array<{ port: ResolvedDiagramPort; idx: number }> = [];
  ports.forEach((p, idx) => {
    const m = /(\d+)$/.exec(p.port);
    const num = m ? Number(m[1]) : 0;
    if (num >= 1 && num <= slots && !slotMap.has(num)) {
      slotMap.set(num, { port: p, idx });
    } else {
      overflow.push({ port: p, idx });
    }
  });
  let cursor = 1;
  for (const item of overflow) {
    while (slotMap.has(cursor) && cursor <= slots) cursor++;
    if (cursor <= slots) slotMap.set(cursor++, item);
  }

  const anchors = new Map<number, { x: number; y: number }>();
  const banksSvg: string[] = [];
  for (let r = 0; r < rows; r++) {
    const ry = startY + r * (rowH + rowGap);
    for (let b = 0; b < banks; b++) {
      const bx = earW + leftPad + b * (bankW + bankGap);
      let cells = `<rect x="${bx - 2}" y="${ry - 2}" width="${bankW + 4}" height="${rowH + 4}" rx="3" fill="#09090b" stroke="${HW_PORT_STROKE}" stroke-width="1"/>`;
      for (let c = 0; c < 6; c++) {
        const slotNum = r * colsPerRow + b * 6 + c + 1;
        const cx = bx + c * (slotW + ribW);
        const pad = String(slotNum).padStart(2, '0');
        const hit = slotMap.get(slotNum);
        if (hit) {
          const { port, idx } = hit;
          const spec = PORT_CAD_SPECS[port.media];
          const sc = Math.min((slotW - 3) / spec.viewW, 34 / spec.viewH);
          const ox = (slotW - spec.viewW * sc) / 2;
          const color = port.pips[0] ?? '#58a9e9';
          anchors.set(idx, { x: cx + slotW / 2, y: panelH - 2 });
          cells +=
            `<g class="m-hw-slot${idx === 0 ? ' is-active' : ''}" role="button" tabindex="0" data-port-idx="${idx}" transform="translate(${cx.toFixed(1)}, ${ry})">` +
            `<title>${esc(port.port)}${port.peerName ? ` → ${esc(port.peerName)}` : ''}</title>` +
            `<text x="${(slotW / 2).toFixed(1)}" y="8.5" text-anchor="middle" fill="var(--ink)" font-size="7.5" font-weight="600" font-family="var(--font-mono)">${esc(pad)}</text>` +
            `<g transform="translate(${ox.toFixed(1)}, 11) scale(${sc.toFixed(3)})">` +
            renderPortInsertSvg(port.media, {
              uid,
              connected: port.connected,
              status: port.status,
              ...(port.poe !== undefined ? { poe: port.poe } : {}),
              signalColor: color,
            }) +
            `</g>` +
            `<rect x="2" y="${rowH - 3.2}" width="${slotW - 4}" height="2.2" rx="0.8" fill="${esc(color)}"/>` +
            `<rect class="m-hw-slot-ring" x="0.5" y="0.5" width="${slotW - 1}" height="${rowH - 1}" rx="2" fill="none" stroke-width="1.3"/>` +
            `</g>`;
        } else {
          cells +=
            `<g transform="translate(${cx.toFixed(1)}, ${ry})">` +
            `<text x="${(slotW / 2).toFixed(1)}" y="8.5" text-anchor="middle" fill="var(--ink-faint)" font-size="7" font-family="var(--font-mono)">${esc(pad)}</text>` +
            `<rect x="2" y="12" width="${slotW - 4}" height="${rowH - 16}" rx="2" fill="url(#${esc(uid)}-chassis)" stroke="#09090b" stroke-opacity="0.65" stroke-width="0.9"/>` +
            `</g>`;
        }
      }
      banksSvg.push(cells);
    }
  }

  const label = hw?.model ?? device.name.slice(0, 12);
  const innerSvg =
    eiaEarSvg(uid, 0, panelH) +
    eiaEarSvg(uid, totalW - earW, panelH) +
    `<rect x="${earW}" y="2" width="${bodyW}" height="${panelH - 4}" rx="2.5" fill="url(#${esc(uid)}-chassis)" stroke="${HW_PORT_STROKE}" stroke-width="1.3"/>` +
    `<line x1="${earW + 3}" y1="3.4" x2="${earW + bodyW - 3}" y2="3.4" stroke="${HW_PORT_BEVEL}" stroke-width="1"/>` +
    `<text x="${earW + 10}" y="${panelH / 2 - 2}" fill="var(--ink)" font-size="9" font-weight="700" font-family="var(--font-mono)">${esc(label.slice(0, 8))}</text>` +
    `<text x="${earW + 10}" y="${panelH / 2 + 10}" fill="var(--ink-dim)" font-size="7.5" font-family="var(--font-mono)">${slots}P · ${rows}U</text>` +
    banksSvg.join('');

  return { viewW: totalW, viewH: panelH, innerSvg, anchors };
}

/** 3. Rack / Desktop Front-Panel Hardware Top Block (`switch`, `firewall`, `router`, `server`, `nas`, `pdu`, `ups`, `front-panel`) */
function buildFrontPanelTopBlock(
  device: DeviceHardwareViewInput,
  ports: readonly ResolvedDiagramPort[],
  uid: string,
): TopHardwareBlock {
  const hw = device.hardware;
  const kind = hw?.kind ?? 'front-panel';
  const isDesktop = hw?.formFactor === 'desktop';
  const is10 = hw?.formFactor === 'rack-10in';
  const earW = isDesktop ? 0 : 44;
  const count = Math.max(1, ports.length);
  const slotW = 54;
  const slotGap = 4;
  const slotH = 56;
  const bankInnerW = count * slotW + Math.max(0, count - 1) * slotGap;
  const ledBayW = 92;
  const bodyW = Math.max(is10 ? 480 : isDesktop ? 360 : 540, ledBayW + bankInnerW + 44);
  const totalW = earW * 2 + bodyW;
  const panelH = 92;
  const statusHex = PORT_SIGNAL_HEX[device.status ?? 'up'] ?? '#4cbc64';
  const modelText = (hw?.model ?? device.name).slice(0, 14);

  const bankX = earW + ledBayW + 20;
  const bankY = Math.round((panelH - slotH) / 2);
  const anchors = new Map<number, { x: number; y: number }>();

  const portNodes = ports
    .map((p, idx) => {
      const cx = bankX + idx * (slotW + slotGap);
      const spec = PORT_CAD_SPECS[p.media];
      const sc = Math.min((slotW - 6) / spec.viewW, 32 / spec.viewH);
      const ox = (slotW - spec.viewW * sc) / 2;
      const color = p.pips[0] ?? '#58a9e9';
      anchors.set(idx, { x: cx + slotW / 2, y: panelH - 2 });
      return (
        `<g class="m-hw-slot${idx === 0 ? ' is-active' : ''}" role="button" tabindex="0" data-port-idx="${idx}" transform="translate(${cx.toFixed(1)}, ${bankY})">` +
        `<title>${esc(p.port)}${p.peerName ? ` → ${esc(p.peerName)}` : ''}</title>` +
        `<text x="${(slotW / 2).toFixed(1)}" y="10" text-anchor="middle" fill="var(--ink)" font-size="8" font-weight="600" font-family="var(--font-mono)">${esc(
          clipText(p.port, 8),
        )}</text>` +
        `<g transform="translate(${ox.toFixed(1)}, 14) scale(${sc.toFixed(3)})">` +
        renderPortInsertSvg(p.media, {
          uid,
          connected: p.connected,
          status: p.status,
          ...(p.poe !== undefined ? { poe: p.poe } : {}),
          signalColor: color,
        }) +
        `</g>` +
        `<rect x="3" y="${slotH - 3.2}" width="${slotW - 6}" height="2.2" rx="0.8" fill="${esc(color)}"/>` +
        `<rect class="m-hw-slot-ring" x="0.5" y="0.5" width="${slotW - 1}" height="${slotH - 1}" rx="2" fill="none" stroke-width="1.3"/>` +
        `</g>`
      );
    })
    .join('');

  const innerSvg =
    (!isDesktop ? eiaEarSvg(uid, 0, panelH) + eiaEarSvg(uid, totalW - earW, panelH) : '') +
    `<rect x="${earW}" y="2" width="${bodyW}" height="${panelH - 4}" rx="${isDesktop ? 6 : 2.5}" fill="url(#${esc(uid)}-chassis)" stroke="${HW_PORT_STROKE}" stroke-width="1.3"/>` +
    `<line x1="${earW + 4}" y1="3.4" x2="${earW + bodyW - 4}" y2="3.4" stroke="${HW_PORT_BEVEL}" stroke-width="1"/>` +
    `<text x="${earW + 12}" y="20" fill="var(--ink-dim)" font-size="7.5" font-weight="600" letter-spacing="0.06em" font-family="var(--font-mono)">${esc(
      KIND_LABELS[kind].toUpperCase(),
    )}</text>` +
    `<text x="${earW + 12}" y="32" fill="var(--ink)" font-size="9" font-weight="700" font-family="var(--font-mono)">${esc(modelText)}</text>` +
    `<rect x="${earW + 12}" y="44" width="8" height="4.5" rx="1.2" fill="${esc(statusHex)}" stroke="#09090b" stroke-width="0.7"/>` +
    `<text x="${earW + 24}" y="48.2" fill="var(--ink-dim)" font-size="7.2" font-family="var(--font-mono)">SYS</text>` +
    `<rect x="${earW + 12}" y="57" width="8" height="4.5" rx="1.2" fill="#4cbc64" stroke="#09090b" stroke-width="0.7"/>` +
    `<text x="${earW + 24}" y="61.2" fill="var(--ink-dim)" font-size="7.2" font-family="var(--font-mono)">PWR</text>` +
    `<rect x="${earW + 12}" y="70" width="8" height="4.5" rx="1.2" fill="#19A9B8" stroke="#09090b" stroke-width="0.7"/>` +
    `<text x="${earW + 24}" y="74.2" fill="var(--ink-dim)" font-size="7.2" font-family="var(--font-mono)">LNK</text>` +
    `<line x1="${earW + ledBayW + 8}" y1="12" x2="${earW + ledBayW + 8}" y2="${panelH - 12}" stroke="${HW_PORT_STROKE_SUBTLE}" stroke-width="1"/>` +
    `<rect x="${bankX - 3}" y="${bankY - 3}" width="${bankInnerW + 6}" height="${slotH + 6}" rx="3.2" fill="#09090b" stroke="${HW_PORT_STROKE}" stroke-width="1"/>` +
    portNodes;

  return { viewW: totalW, viewH: panelH, innerSvg, anchors };
}

/** 4. Wireless Access Point Top Block (`access-point`) */
function buildAccessPointTopBlock(
  device: DeviceHardwareViewInput,
  ports: readonly ResolvedDiagramPort[],
  uid: string,
): TopHardwareBlock {
  const p0 = ports[0];
  const statusHex = PORT_SIGNAL_HEX[device.status ?? 'up'] ?? '#4cbc64';
  const ringHex = device.status === 'up' || !device.status ? '#19A9B8' : statusHex;
  const specLine = (device.hardware?.model ?? device.role ?? 'Wi-Fi 7 · 6 GHz').slice(0, 22);
  const uplinkLine = p0
    ? `${p0.port.toUpperCase()} · ${p0.speed ?? '2.5G'}${p0.poe ? ' PoE+' : ''}`
    : 'MAIN · 2.5G PoE+';

  const anchors = new Map<number, { x: number; y: number }>();
  if (ports.length > 0) anchors.set(0, { x: 199, y: 116 });

  const innerSvg =
    `<g transform="translate(8, 2)">` +
    `<circle cx="62" cy="60" r="54" fill="url(#${esc(uid)}-chassis)" stroke="${HW_PORT_STROKE}" stroke-width="1.35"/>` +
    `<path d="M 18 29 A 52.5 52.5 0 0 1 106 29" fill="none" stroke="${HW_PORT_BEVEL}" stroke-width="1.1" stroke-linecap="round"/>` +
    `<circle cx="62" cy="60" r="46" fill="none" stroke="${HW_PORT_STROKE_SUBTLE}" stroke-width="0.9"/>` +
    `<circle cx="62" cy="60" r="16" fill="none" stroke="${esc(ringHex)}" stroke-opacity="0.18" stroke-width="4.5"/>` +
    `<circle cx="62" cy="60" r="16" fill="none" stroke="${esc(ringHex)}" stroke-width="2.1"/>` +
    `<circle cx="62" cy="60" r="2.2" fill="${esc(ringHex)}"/>` +
    `<text x="62" y="99" text-anchor="middle" fill="var(--ink-dim)" font-size="7" font-weight="600" letter-spacing="0.06em" font-family="var(--font-mono)">FRONT · RADOME</text>` +
    `</g>` +
    `<line x1="142" y1="10" x2="142" y2="114" stroke="var(--line)" stroke-dasharray="3 3" stroke-width="1"/>` +
    `<g transform="translate(156, 8)">` +
    `<rect x="0" y="0" width="226" height="108" rx="9" fill="url(#${esc(uid)}-chassis)" stroke="${HW_PORT_STROKE}" stroke-width="1.3"/>` +
    `<line x1="8" y1="1.5" x2="218" y2="1.5" stroke="${HW_PORT_BEVEL}" stroke-width="1"/>` +
    `<rect x="10" y="24" width="66" height="72" rx="6" fill="url(#${esc(uid)}-recess)" stroke="${HW_PORT_STROKE_SUBTLE}" stroke-width="1"/>` +
    `<text x="43" y="17" text-anchor="middle" fill="var(--ink-dim)" font-size="7" font-weight="700" font-family="var(--font-mono)">REAR BAY</text>` +
    `<g class="m-hw-slot is-active" role="button" tabindex="0" data-port-idx="0" transform="translate(16, 33) scale(0.84)">` +
    renderPortInsertSvg(p0?.media ?? 'rj45', {
      uid,
      connected: p0?.connected ?? true,
      status: p0?.status ?? device.status ?? 'up',
      ...(p0?.poe !== undefined ? { poe: p0.poe } : { poe: true }),
    }) +
    `</g>` +
    `<text x="88" y="24" fill="var(--ink-dim)" font-size="7.2" font-weight="600" letter-spacing="0.06em" font-family="var(--font-mono)">WIRELESS AP</text>` +
    `<text x="88" y="40" fill="var(--ink)" font-size="10.2" font-weight="700" font-family="var(--font-mono)">${esc(specLine)}</text>` +
    `<line x1="88" y1="54" x2="212" y2="54" stroke="${HW_PORT_STROKE_SUBTLE}" stroke-width="0.9"/>` +
    `<text x="88" y="72" fill="var(--ink)" font-size="9" font-weight="700" font-family="var(--font-mono)">${esc(uplinkLine)}</text>` +
    `<text x="88" y="88" fill="var(--ink-dim)" font-size="8.2" font-family="var(--font-mono)">${esc(
      p0?.peerName ? `← ${p0.peerName}${p0.peerPort ? `:${p0.peerPort}` : ''}` : 'PoE Uplink',
    )}</text>` +
    `</g>`;

  return { viewW: 390, viewH: 124, innerSvg, anchors };
}

/** 5. FTTH Optical Network Terminal Top Block (`ont`) */
function buildOntTopBlock(
  device: DeviceHardwareViewInput,
  ports: readonly ResolvedDiagramPort[],
  uid: string,
): TopHardwareBlock {
  const statusHex = PORT_SIGNAL_HEX[device.status ?? 'up'] ?? '#4cbc64';
  const modelText = (device.hardware?.model ?? 'ONT-XGS-10G').slice(0, 14);
  const w = 390;
  const h = 92;
  const anchors = new Map<number, { x: number; y: number }>();

  const portNodes = ports
    .slice(0, 4)
    .map((p, idx) => {
      const cx = 186 + idx * 46;
      const spec = PORT_CAD_SPECS[p.media];
      const sc = Math.min(38 / spec.viewW, 30 / spec.viewH);
      const color = p.pips[0] ?? '#19A9B8';
      anchors.set(idx, { x: cx + 20, y: h - 6 });
      return (
        `<g class="m-hw-slot${idx === 0 ? ' is-active' : ''}" role="button" tabindex="0" data-port-idx="${idx}" transform="translate(${cx}, 18)">` +
        `<text x="20" y="9" text-anchor="middle" fill="var(--ink)" font-size="7.5" font-weight="600" font-family="var(--font-mono)">${esc(
          p.port.slice(0, 6),
        )}</text>` +
        `<g transform="translate(2, 13) scale(${sc.toFixed(3)})">` +
        renderPortInsertSvg(p.media, { uid, connected: p.connected, status: p.status, signalColor: color }) +
        `</g>` +
        `<rect x="2" y="48" width="36" height="2.2" rx="0.8" fill="${esc(color)}"/>` +
        `<rect class="m-hw-slot-ring" x="0.5" y="0.5" width="39" height="51" rx="2" fill="none" stroke-width="1.3"/>` +
        `</g>`
      );
    })
    .join('');

  const innerSvg =
    `<rect x="24" y="${h - 6}" width="32" height="5.5" rx="2" fill="#141418"/>` +
    `<rect x="${w - 56}" y="${h - 6}" width="32" height="5.5" rx="2" fill="#141418"/>` +
    `<rect x="1" y="2" width="${w - 2}" height="${h - 8}" rx="6" fill="url(#${esc(uid)}-chassis)" stroke="${HW_PORT_STROKE}" stroke-width="1.3"/>` +
    `<line x1="6" y1="3.4" x2="${w - 6}" y2="3.4" stroke="${HW_PORT_BEVEL}" stroke-width="1"/>` +
    `<text x="14" y="20" fill="var(--ink-dim)" font-size="7.2" font-weight="600" letter-spacing="0.06em" font-family="var(--font-mono)">DEMARC</text>` +
    `<text x="14" y="32" fill="var(--ink)" font-size="9" font-weight="700" font-family="var(--font-mono)">${esc(modelText)}</text>` +
    `<rect x="14" y="44" width="8" height="4.5" rx="1.2" fill="#4cbc64" stroke="#09090b" stroke-width="0.7"/>` +
    `<text x="26" y="48.2" fill="var(--ink-dim)" font-size="7.2" font-family="var(--font-mono)">PWR</text>` +
    `<rect x="14" y="57" width="8" height="4.5" rx="1.2" fill="${esc(statusHex)}" stroke="#09090b" stroke-width="0.7"/>` +
    `<text x="26" y="61.2" fill="var(--ink-dim)" font-size="7.2" font-family="var(--font-mono)">PON</text>` +
    `<g transform="translate(108, 18)">` +
    `<rect x="-2" y="-2" width="44" height="56" rx="3" fill="#09090b" stroke="${HW_PORT_STROKE}" stroke-width="1"/>` +
    `<text x="20" y="9" text-anchor="middle" fill="#4cbc64" font-size="7.5" font-weight="700" font-family="var(--font-mono)">PON</text>` +
    `<g transform="translate(2, 13) scale(0.58)">${renderPortInsertSvg('pon', { uid, connected: device.status !== 'down', status: device.status ?? 'up' })}</g>` +
    `<rect x="2" y="48" width="36" height="2.2" rx="0.8" fill="#4cbc64"/>` +
    `</g>` +
    (ports.length > 0
      ? `<rect x="182" y="16" width="${Math.min(ports.length, 4) * 46 + 4}" height="56" rx="3" fill="#09090b" stroke="${HW_PORT_STROKE}" stroke-width="1"/>` +
        portNodes
      : '');

  return { viewW: w, viewH: h, innerSvg, anchors };
}

function cableColorForPort(p: ResolvedDiagramPort, meta?: InspectorLinkMeta): string {
  if (meta?.color) return meta.color;
  if (p.status === 'down') return '#fc7145';
  if (p.status === 'degraded') return '#f2af54';
  if (p.kind === 'power') return '#f2af54';
  if (p.kind === 'fiber') return '#19A9B8';
  if (p.kind === 'dac') return '#4cbc64';
  if (p.mode === 'tunnel' || meta?.encap || p.kind === 'virtual') return '#19A9B8';
  if (p.pips[0]) return p.pips[0];
  return '#58a9e9';
}

function renderRoutedCableSvg(
  p: ResolvedDiagramPort,
  idx: number,
  points: ReadonlyArray<{ x: number; y: number }>,
  sleeveX: number,
  sleeveBottomY: number,
  meta?: InspectorLinkMeta,
): string {
  const color = cableColorForPort(p, meta);
  const first = points[0]!;
  const last = points[points.length - 1]!;

  // Build rounded orthogonal SVG path through waypoints
  const buildPath = (pts: ReadonlyArray<{ x: number; y: number }>, r = 6): string => {
    if (pts.length < 2) return '';
    let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1]!;
      const cur = pts[i]!;
      const next = pts[i + 1]!;
      const d1 = Math.hypot(cur.x - prev.x, cur.y - prev.y);
      const d2 = Math.hypot(next.x - cur.x, next.y - cur.y);
      const cr = Math.min(r, d1 / 2, d2 / 2);
      if (cr < 0.5) {
        d += ` L ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
        continue;
      }
      const p1x = cur.x - ((cur.x - prev.x) / d1) * cr;
      const p1y = cur.y - ((cur.y - prev.y) / d1) * cr;
      const p2x = cur.x + ((next.x - cur.x) / d2) * cr;
      const p2y = cur.y + ((next.y - cur.y) / d2) * cr;
      d += ` L ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${cur.x.toFixed(1)} ${cur.y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`;
    }
    const end = pts[pts.length - 1]!;
    d += ` L ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
    return d;
  };

  const offsetPath = (pts: ReadonlyArray<{ x: number; y: number }>, delta: number): string => {
    // Shift vertical segments in X and horizontal segments in Y by delta so twin strands stay parallel
    const shifted = pts.map((pt, i) => {
      let dx = 0;
      let dy = 0;
      if (i === 0 || i === pts.length - 1) {
        dx = delta;
      } else {
        dx = delta;
        dy = delta * 0.75;
      }
      return { x: pt.x + dx, y: pt.y + dy };
    });
    return buildPath(shifted, 5);
  };

  const pathD = buildPath(points, 6);
  const isFiber = p.kind === 'fiber';
  const isDac = p.kind === 'dac';
  const isLag = Boolean(meta?.lag);
  const isDashed =
    p.mode === 'tunnel' ||
    Boolean(meta?.encap) ||
    p.kind === 'virtual' ||
    p.kind === 'wireless' ||
    p.status === 'down';

  let strandsSvg = '';
  if (isFiber || isLag) {
    const d1 = offsetPath(points, -1.9);
    const d2 = offsetPath(points, 1.9);
    strandsSvg =
      `<path d="${d1}" fill="none" stroke="#09090b" stroke-opacity="0.55" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d2}" fill="none" stroke="#09090b" stroke-opacity="0.55" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d1}" fill="none" stroke="${esc(color)}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d2}" fill="none" stroke="${esc(color)}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (isDac) {
    strandsSvg =
      `<path d="${pathD}" fill="none" stroke="#09090b" stroke-opacity="0.65" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${pathD}" fill="none" stroke="${esc(color)}" stroke-width="3.9" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${pathD}" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.0" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    strandsSvg =
      `<path d="${pathD}" fill="none" stroke="#09090b" stroke-opacity="0.55" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${pathD}" fill="none" stroke="${esc(color)}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"${
        isDashed ? ' stroke-dasharray="5.5 3.5"' : ''
      }/>`;
  }

  const bootW = isDac || isFiber ? 9 : 7.5;
  const topBoot = `<rect x="${(first.x - bootW / 2).toFixed(1)}" y="${(first.y - 1).toFixed(1)}" width="${bootW}" height="8" rx="1.6" fill="${esc(color)}" stroke="#09090b" stroke-width="0.9"/>`;
  const botBoot = `<rect x="${(last.x - bootW / 2).toFixed(1)}" y="${(last.y - 7).toFixed(1)}" width="${bootW}" height="8" rx="1.6" fill="${esc(color)}" stroke="#09090b" stroke-width="0.9"/>`;

  const kindWord = meta?.lag
    ? meta.lag.toUpperCase()
    : meta?.encap
      ? meta.encap.toUpperCase()
      : p.kind
        ? p.kind.toUpperCase()
        : p.mediaLabel.toUpperCase();
  const line1 = [p.speed, p.poe ? poeLabel(p.poe) : kindWord].filter(Boolean).join(' · ') || kindWord;
  const line2 = p.vlans ? `v${clipText(p.vlans, 12)}` : p.poe ? kindWord : undefined;
  const pillH = line2 ? 27 : 18;
  const pillW = Math.min(110, Math.max(60, Math.max(line1.length, line2?.length ?? 0) * 5.7 + 16));
  const pillY = sleeveBottomY - pillH;

  const sleeve =
    `<g transform="translate(${(sleeveX - pillW / 2).toFixed(1)}, ${pillY.toFixed(1)})">` +
    `<rect x="0" y="0" width="${pillW.toFixed(1)}" height="${pillH}" rx="4.5" fill="var(--panel)" stroke="${HW_PORT_STROKE}" stroke-width="1"/>` +
    `<rect x="0" y="0" width="3.5" height="${pillH}" rx="1.5" fill="${esc(color)}"/>` +
    `<text x="${(pillW / 2 + 1.5).toFixed(1)}" y="${line2 ? 11.5 : 12.2}" text-anchor="middle" fill="var(--ink)" font-size="8.2" font-weight="600" font-family="var(--font-mono)">${esc(
      clipText(line1, 16),
    )}</text>` +
    (line2
      ? `<text x="${(pillW / 2 + 1.5).toFixed(1)}" y="21.8" text-anchor="middle" fill="var(--ink-dim)" font-size="7.4" font-family="var(--font-mono)">${esc(
          clipText(line2, 16),
        )}</text>`
      : '') +
    `</g>`;

  const linkAttr = p.linkId ? ` data-link-id="${esc(p.linkId)}"` : '';
  return (
    `<g class="m-wire-cable${idx === 0 ? ' is-active' : ''}" role="button" tabindex="0" data-port-idx="${idx}"${linkAttr}>` +
    `<title>Inspect cable: ${esc(p.port)} → ${esc(p.peerName ?? '')}${p.peerPort ? `:${esc(p.peerPort)}` : ''} (${esc(line1)})</title>` +
    `<path d="${pathD}" fill="none" stroke="transparent" stroke-width="14"/>` +
    strandsSvg +
    topBoot +
    botBoot +
    sleeve +
    `</g>`
  );
}

function renderPeerCardSvg(
  p: ResolvedDiagramPort,
  idx: number,
  cx: number,
  y: number,
  cardW: number,
  cardH: number,
  peer?: InspectorPeerInfo,
): string {
  const x = cx - cardW / 2;
  const peerId = p.peerId ?? '';
  const peerName = peer?.name ?? p.peerName ?? peerId;
  const statusHex = PORT_SIGNAL_HEX[peer?.status ?? p.status ?? 'up'] ?? '#4cbc64';
  const portChip = p.peerPort ? clipText(p.peerPort, 14) : '—';
  const chipW = Math.min(cardW - 14, Math.max(36, portChip.length * 5.5 + 12));
  const sub = peer?.mgmtIp ?? peer?.role ?? '';
  const maxChars = Math.max(12, Math.floor((cardW - 14) / 6.2));

  return (
    `<g class="m-wire-peer${idx === 0 ? ' is-active' : ''}" role="button" tabindex="0" data-goto="${esc(peerId)}" data-port-idx="${idx}" transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">` +
    `<title>Inspect ${esc(peerName)} (Shift+click to compare in split)</title>` +
    `<rect class="m-wire-peer-bg" x="0" y="0" width="${cardW}" height="${cardH}" rx="8" fill="var(--panel)" stroke="${HW_PORT_STROKE}" stroke-width="1.15"/>` +
    `<rect x="${((cardW - chipW) / 2).toFixed(1)}" y="-7" width="${chipW.toFixed(1)}" height="14" rx="4" fill="var(--bg)" stroke="${HW_PORT_STROKE}" stroke-width="1"/>` +
    `<text x="${(cardW / 2).toFixed(1)}" y="2.8" text-anchor="middle" fill="var(--ink)" font-size="7.6" font-weight="600" font-family="var(--font-mono)">${esc(
      portChip,
    )}</text>` +
    (peer?.icon
      ? `<use href="#ic-${cssSafe(peer.icon)}" x="${((cardW - 22) / 2).toFixed(1)}" y="12" width="22" height="22"/>`
      : '') +
    `<circle cx="${(cardW - 10).toFixed(1)}" cy="14" r="3" fill="${esc(statusHex)}"/>` +
    `<text x="${(cardW / 2).toFixed(1)}" y="49" text-anchor="middle" fill="var(--ink)" font-size="9.2" font-weight="600" font-family="var(--font-sans)">${esc(
      clipText(peerName, maxChars),
    )}</text>` +
    (sub
      ? `<text x="${(cardW / 2).toFixed(1)}" y="62" text-anchor="middle" fill="var(--ink-dim)" font-size="7.8" font-family="var(--font-mono)">${esc(
          clipText(sub, maxChars + 2),
        )}</text>`
      : '') +
    `</g>`
  );
}

/** Greedy interval packer so no two horizontal bus segments share the same Y track. */
function packHorizontalTracks(
  segments: ReadonlyArray<{ id: number; x1: number; x2: number }>,
  pad = 10,
): Map<number, number> {
  const trackEnd: Array<Array<[number, number]>> = [];
  const result = new Map<number, number>();
  for (const seg of segments) {
    const lo = Math.min(seg.x1, seg.x2) - pad;
    const hi = Math.max(seg.x1, seg.x2) + pad;
    let placed = -1;
    for (let t = 0; t < trackEnd.length; t++) {
      const overlaps = trackEnd[t]!.some(([a, b]) => !(hi < a || lo > b));
      if (!overlaps) {
        trackEnd[t]!.push([lo, hi]);
        placed = t;
        break;
      }
    }
    if (placed === -1) {
      placed = trackEnd.length;
      trackEnd.push([[lo, hi]]);
    }
    result.set(seg.id, placed);
  }
  return result;
}

/**
 * Primary Inspector hardware & wiring diagram renderer — YAML `device.hardware.kind`
 * decides the top hardware component (`'ports'` by default, `'patch-panel'`, `'front-panel'`,
 * `'switch'`, `'firewall'`, `'router'`, `'server'`, `'nas'`, `'pdu'`, `'ups'`, `'access-point'`, `'ont'`),
 * then routes real physical cables in a planar multi-row CAD grid so nothing ever overlaps.
 */
export function renderDeviceHardwareView(
  device: DeviceHardwareViewInput,
  ports: readonly ResolvedDiagramPort[],
  uid = 'm-hw-insp',
  opts: HardwareDiagramOptions = {},
): RenderedHardwareView {
  const kind: DeviceHardwareKind = device.hardware?.kind ?? 'ports';
  const kindLabel = KIND_LABELS[kind] ?? 'Ports';

  const connectedCount = ports.filter((p) => Boolean(p.peerId)).length;
  // Clever responsive multi-row column count: never cram 5+ devices into one row
  const cols =
    connectedCount <= 3
      ? Math.max(1, connectedCount)
      : connectedCount === 4
        ? 2
        : connectedCount <= 6
          ? 3
          : 4;

  const peerCardW = cols <= 2 ? 128 : cols === 3 ? 114 : 120;
  const peerCardH = 74;
  const peerGap = 12;
  const colPitch = peerCardW + peerGap;

  let top: TopHardwareBlock;
  if (kind === 'ports') {
    top = buildPortsTopBlock(device, ports, uid, Math.min(104, colPitch));
  } else if (kind === 'patch-panel') {
    top = buildPatchPanelTopBlock(device, ports, uid);
  } else if (kind === 'access-point') {
    top = buildAccessPointTopBlock(device, ports, uid);
  } else if (kind === 'ont') {
    top = buildOntTopBlock(device, ports, uid);
  } else {
    top = buildFrontPanelTopBlock(device, ports, uid);
  }

  // Collect connected ports sorted by their top anchor X so zero cables cross
  const connected = ports
    .map((p, idx) => ({ port: p, idx, anchor: top.anchors.get(idx) }))
    .filter((entry): entry is { port: ResolvedDiagramPort; idx: number; anchor: { x: number; y: number } } =>
      Boolean(entry.port.peerId && entry.anchor),
    )
    .sort((a, b) => a.anchor.x - b.anchor.x);

  if (connected.length === 0) {
    const svg =
      `<svg viewBox="0 0 ${top.viewW} ${top.viewH}" class="m-hw-svg" role="group" aria-label="${esc(device.name)} ${esc(kindLabel)}">` +
      top.innerSvg +
      `</svg>`;
    return { kind, kindLabel, mode: 'svg', markup: svg };
  }

  type ConnectedEntry = (typeof connected)[number];
  interface PlacedPeer {
    entry: ConnectedEntry;
    row: number;
    col: number;
    side: 'center' | 'left' | 'right';
    gutterRank: number; // 0 = outermost vertical raceway track
  }

  // Peel outer ports into lower rows (R-1 down to 1) and keep innermost ports in Row 0 -> mathematically planar!
  const numRows = Math.ceil(connected.length / cols);
  const rowSlices: Array<{ left: ConnectedEntry[]; right: ConnectedEntry[]; center: ConnectedEntry[] }> =
    Array.from({ length: numRows }, () => ({ left: [], right: [], center: [] }));

  let lo = 0;
  let hi = connected.length;
  for (let r = numRows - 1; r >= 1; r--) {
    const remaining = hi - lo;
    const minForAbove = r * cols;
    const take = Math.min(cols, Math.max(1, remaining - minForAbove));
    const leftTake = Math.ceil(take / 2);
    const rightTake = take - leftTake;
    for (let i = 0; i < leftTake; i++) rowSlices[r]!.left.push(connected[lo++]!);
    const rightItems: ConnectedEntry[] = [];
    for (let i = 0; i < rightTake; i++) rightItems.unshift(connected[--hi]!);
    rowSlices[r]!.right.push(...rightItems);
  }
  for (let i = lo; i < hi; i++) rowSlices[0]!.center.push(connected[i]!);

  const placed: PlacedPeer[] = [];
  // Row 0 (center)
  rowSlices[0]!.center.forEach((entry, c) => {
    placed.push({ entry, row: 0, col: c, side: 'center', gutterRank: -1 });
  });
  // Rows 1..numRows-1 (outer raceways)
  let leftRankSeq = 0;
  let rightRankSeq = 0;
  // Assign outermost rank 0 to deepest row's leftmost/rightmost ports
  for (let r = numRows - 1; r >= 1; r--) {
    const slice = rowSlices[r]!;
    const rowItems = [...slice.left, ...slice.right];
    slice.left.forEach((entry, i) => {
      placed.push({ entry, row: r, col: i, side: 'left', gutterRank: leftRankSeq++ });
    });
    // Rightmost port gets lowest rightRank (outermost track)
    const rLen = slice.right.length;
    for (let i = rLen - 1; i >= 0; i--) {
      const entry = slice.right[i]!;
      const col = rowItems.length - (rLen - i);
      placed.push({ entry, row: r, col, side: 'right', gutterRank: rightRankSeq++ });
    }
  }

  const leftRaceCount = leftRankSeq;
  const rightRaceCount = rightRankSeq;
  const trackPitch = 11;
  const raceMargin = 14;
  const leftRaceW = leftRaceCount > 0 ? leftRaceCount * trackPitch + raceMargin : 12;
  const rightRaceW = rightRaceCount > 0 ? rightRaceCount * trackPitch + raceMargin : 12;

  const gridW = cols * peerCardW + Math.max(0, cols - 1) * peerGap;
  const totalW = Math.max(304, top.viewW + 24, gridW + leftRaceW + rightRaceW);
  const topOffsetX = Math.round((totalW - top.viewW) / 2);
  const gridLeftX = Math.round((totalW - gridW) / 2);
  const topY = 4;

  // Vertical raceway X coordinates (rank 0 = outermost, increasing rank moves inward toward grid)
  const leftGutterX = (rank: number): number =>
    gridLeftX - raceMargin - (leftRaceCount - 1 - rank) * trackPitch;
  const rightGutterX = (rank: number): number =>
    gridLeftX + gridW + raceMargin + (rightRaceCount - 1 - rank) * trackPitch;

  // Compute peer X center for each placed item (center-aligned per row)
  const rowCounts = Array.from({ length: numRows }, (_, r) =>
    placed.filter((p) => p.row === r).length,
  );
  const peerCenterX = (p: PlacedPeer): number => {
    const cnt = rowCounts[p.row]!;
    const rw = cnt * peerCardW + Math.max(0, cnt - 1) * peerGap;
    const rx = Math.round((totalW - rw) / 2);
    return rx + p.col * colPitch + peerCardW / 2;
  };

  // Top horizontal breakout bus tracks:
  // Pack outer raceway peel-offs in upper tracks (0..raceTracks-1), and Row 0 center cables
  // strictly BELOW them (raceTracks+) so inner cables NEVER cross outer raceway drops!
  const raceSegments: Array<{ id: number; x1: number; x2: number }> = [];
  const centerSegments: Array<{ id: number; x1: number; x2: number }> = [];
  const leftPlaced = placed
    .filter((p) => p.side === 'left')
    .sort((a, b) => a.gutterRank - b.gutterRank);
  const rightPlaced = placed
    .filter((p) => p.side === 'right')
    .sort((a, b) => a.gutterRank - b.gutterRank);
  const centerPlaced = placed.filter((p) => p.side === 'center');

  for (const p of leftPlaced) {
    raceSegments.push({ id: p.entry.idx, x1: topOffsetX + p.entry.anchor.x, x2: leftGutterX(p.gutterRank) });
  }
  for (const p of rightPlaced) {
    raceSegments.push({ id: p.entry.idx, x1: topOffsetX + p.entry.anchor.x, x2: rightGutterX(p.gutterRank) });
  }
  for (const p of centerPlaced) {
    const ax = topOffsetX + p.entry.anchor.x;
    const px = peerCenterX(p);
    if (Math.abs(ax - px) >= 1.5) {
      centerSegments.push({ id: p.entry.idx, x1: ax, x2: px });
    }
  }
  const raceTracks = packHorizontalTracks(raceSegments, 10);
  const raceTrackCount = raceTracks.size > 0 ? Math.max(...raceTracks.values()) + 1 : 0;
  const centerTracks = packHorizontalTracks(centerSegments, 10);
  const topTracks = new Map<number, number>(raceTracks);
  for (const [id, t] of centerTracks) {
    topTracks.set(id, raceTrackCount + t);
  }
  const topTrackCount = topTracks.size > 0 ? Math.max(...topTracks.values()) + 1 : 0;

  const busGap = 11;
  const sleeveZoneH = 44; // vertical drop reserved exclusively for cable spec sleeve pill
  const topBusStartY = topY + top.viewH + 14;
  const row0Y = topBusStartY + Math.max(1, topTrackCount) * busGap + sleeveZoneH;

  // Compute Y coordinate for each row (with dedicated lower entry bus band between consecutive rows)
  const rowY: number[] = [row0Y];
  const rowEntryTracks: Array<Map<number, number>> = [new Map()];
  const rowEntryStartY: number[] = [0];

  for (let r = 1; r < numRows; r++) {
    const prevRowBottom = rowY[r - 1]! + peerCardH;
    const entryStart = prevRowBottom + 16;
    rowEntryStartY.push(entryStart);

    // Order inner gutter first (highest track in entry band) so outer gutters pass cleanly below
    const rLeft = placed
      .filter((p) => p.row === r && p.side === 'left')
      .sort((a, b) => b.gutterRank - a.gutterRank);
    const rRight = placed
      .filter((p) => p.row === r && p.side === 'right')
      .sort((a, b) => b.gutterRank - a.gutterRank);
    const segs: Array<{ id: number; x1: number; x2: number }> = [
      ...rLeft.map((p) => ({ id: p.entry.idx, x1: leftGutterX(p.gutterRank), x2: peerCenterX(p) })),
      ...rRight.map((p) => ({ id: p.entry.idx, x1: rightGutterX(p.gutterRank), x2: peerCenterX(p) })),
    ];
    const tracks = packHorizontalTracks(segs, 10);
    rowEntryTracks.push(tracks);
    const tCount = tracks.size > 0 ? Math.max(...tracks.values()) + 1 : 1;
    rowY.push(entryStart + tCount * busGap + sleeveZoneH);
  }

  const totalH = rowY[numRows - 1]! + peerCardH + 10;

  const cablesSvg: string[] = [];
  const peersSvg: string[] = [];

  for (const p of placed) {
    const ax = topOffsetX + p.entry.anchor.x;
    const ay = topY + p.entry.anchor.y;
    const px = peerCenterX(p);
    const py = rowY[p.row]! - 7;
    const meta = p.entry.port.linkId ? opts.linkMetaOf?.(p.entry.port.linkId) : undefined;
    const peer = p.entry.port.peerId ? opts.peerOf?.(p.entry.port.peerId) : undefined;

    let pts: Array<{ x: number; y: number }>;
    if (p.row === 0) {
      if (Math.abs(ax - px) < 1.5) {
        pts = [
          { x: ax, y: ay },
          { x: px, y: py },
        ];
      } else {
        const ty = topBusStartY + (topTracks.get(p.entry.idx) ?? 0) * busGap;
        pts = [
          { x: ax, y: ay },
          { x: ax, y: ty },
          { x: px, y: ty },
          { x: px, y: py },
        ];
      }
    } else {
      const gx = p.side === 'left' ? leftGutterX(p.gutterRank) : rightGutterX(p.gutterRank);
      const topTy = topBusStartY + (topTracks.get(p.entry.idx) ?? 0) * busGap;
      const entryTy = rowEntryStartY[p.row]! + (rowEntryTracks[p.row]!.get(p.entry.idx) ?? 0) * busGap;
      pts = [
        { x: ax, y: ay },
        { x: ax, y: topTy },
        { x: gx, y: topTy },
        { x: gx, y: entryTy },
        { x: px, y: entryTy },
        { x: px, y: py },
      ];
    }

    cablesSvg.push(renderRoutedCableSvg(p.entry.port, p.entry.idx, pts, px, py - 11, meta));
    peersSvg.push(renderPeerCardSvg(p.entry.port, p.entry.idx, px, rowY[p.row]!, peerCardW, peerCardH, peer));
  }

  const svg =
    `<svg viewBox="0 0 ${totalW} ${totalH}" class="m-hw-svg m-wire-diagram" style="width:100%" role="group" aria-label="${esc(
      device.name,
    )} port wiring diagram">` +
    cablesSvg.join('') +
    `<g transform="translate(${topOffsetX}, ${topY})">${top.innerSvg}</g>` +
    peersSvg.join('') +
    `</svg>`;

  return { kind, kindLabel, mode: 'svg', markup: svg };
}
