import type { Device, Link, NetworkDef, PoeMode, Topology, Zone } from '@marrow/model';
import { parseEndpoint } from './endpoint.js';
import type { RawTopology } from './zodSchema.js';

/** Deterministic TIA / OKLCH-inspired fallback swatches when a `networks:` entry omits `color:`. */
const NETWORK_SWATCHES = [
  '#38bdf8', // Glacier / Sky
  '#34d399', // Emerald
  '#f59e0b', // Amber / Saffron
  '#a78bfa', // Violet
  '#fb7185', // Rose / Coral
  '#2dd4bf', // Teal
  '#60a5fa', // Blue
  '#facc15', // Gold
] as const;

/**
 * Turn a structurally + semantically valid raw document into the normalized
 * model. Only called after validation reports zero errors, so endpoint
 * parsing here cannot fail.
 */
export function rawToTopology(raw: RawTopology): Topology {
  const networks: NetworkDef[] = raw.networks.map((n, idx) => {
    const net: NetworkDef = {
      id: n.id,
      name: n.name ?? n.id.toUpperCase(),
      color: n.color ?? NETWORK_SWATCHES[idx % NETWORK_SWATCHES.length]!,
    };
    if (n.vlan !== undefined) net.vlan = n.vlan;
    if (n.cidr !== undefined) net.cidr = n.cidr;
    if (n.description !== undefined) net.description = n.description;
    return net;
  });

  const netById = new Map(networks.map((n) => [n.id, n]));
  const netByVlan = new Map<number, NetworkDef>();
  for (const n of networks) {
    if (n.vlan !== undefined) netByVlan.set(n.vlan, n);
  }

  const zones: Zone[] = raw.zones.map((z) => {
    const zone: Zone = { id: z.id, name: z.name ?? z.id, collapse: z.collapse };
    if (z.parent !== undefined) zone.parent = z.parent;
    if (z.accent !== undefined) zone.accent = z.accent;
    if (z.cidr !== undefined) zone.cidr = z.cidr;
    if (z.note !== undefined) zone.note = z.note;
    return zone;
  });

  const showProfileIp = raw.profile === 'homelab' || raw.profile === 'wan-lab';

  const devices: Device[] = raw.devices.map((d) => {
    const device: Device = {
      id: d.id,
      name: d.name ?? d.id,
      icon: d.icon,
      status: d.status,
      hero: d.hero,
      interfaces: d.interfaces.map((i) => {
        const itf: Device['interfaces'][number] = { name: i.name };
        if (i.description !== undefined) itf.description = i.description;
        if (i.vlan !== undefined) itf.vlan = i.vlan;
        if (i.ip !== undefined) itf.ip = i.ip;
        return itf;
      }),
    };
    if (d.tier !== undefined) device.tier = d.tier;
    if (d.zone !== undefined) device.zone = d.zone;
    if (d.role !== undefined) device.role = d.role;
    if (d.mgmt_ip !== undefined) device.mgmtIp = d.mgmt_ip;
    if (d.subtitle !== undefined) device.subtitle = d.subtitle;
    if (d.tags !== undefined && d.tags.length > 0) device.tags = [...d.tags];
    if (d.ha_pair_with !== undefined) device.haPairWith = d.ha_pair_with;
    if (d.pin !== undefined) device.pin = { x: d.pin.x, y: d.pin.y };
    if (d.accent !== undefined) device.accent = d.accent;
    if (d.note !== undefined) device.note = d.note;
    if (d.config !== undefined) device.config = d.config;
    if (d.hardware !== undefined) {
      const hw: NonNullable<Device['hardware']> = { kind: d.hardware.kind };
      if (d.hardware.preset !== undefined) hw.preset = d.hardware.preset;
      if (d.hardware.form_factor !== undefined) hw.formFactor = d.hardware.form_factor;
      if (d.hardware.u !== undefined) hw.u = d.hardware.u;
      if (d.hardware.slots !== undefined) hw.slots = d.hardware.slots;
      if (d.hardware.model !== undefined) hw.model = d.hardware.model;
      if (d.hardware.surface_color !== undefined) hw.surfaceColor = d.hardware.surface_color;
      device.hardware = hw;
    }
    if (d.custom_fields !== undefined) device.customFields = d.custom_fields;
    if (d.sections !== undefined) device.sections = d.sections as any;
    return device;
  });

  const pairCounter = new Map<string, number>();
  const links: Link[] = raw.links.map((l) => {
    const from = mustParse(l.from);
    const to = mustParse(l.to);
    const pairKey = `${from.device}--${to.device}`;
    const n = (pairCounter.get(pairKey) ?? 0) + 1;
    pairCounter.set(pairKey, n);
    const link: Link = {
      id: `${pairKey}#${n}`,
      from,
      to,
      status: l.status,
      animated: l.animated,
    };
    if (l.kind !== undefined) link.kind = l.kind;
    if (l.speed !== undefined) link.speed = l.speed;
    if (l.lag !== undefined) link.lag = l.lag;
    if (l.mode !== undefined) link.mode = l.mode;
    if (l.vlans !== undefined) link.vlans = String(l.vlans);
    if (l.native_vlan !== undefined) link.nativeVlan = l.native_vlan;
    if (l.encap !== undefined) link.encap = l.encap;
    if (l.protocol !== undefined) link.protocol = l.protocol;
    if (l.lacp !== undefined) link.lacp = l.lacp;
    if (l.poe !== undefined && l.poe !== false) {
      link.poe = (l.poe === true ? 'poe' : l.poe) as PoeMode;
    }
    if (l.ssid !== undefined) link.ssid = l.ssid;

    // Resolve network & cable color: explicit link.color wins, then explicit
    // link.network, then single-VLAN match on access/untagged links.
    let matchedNet: NetworkDef | undefined;
    if (l.network !== undefined) {
      matchedNet = netById.get(l.network);
      link.network = l.network;
    } else if (l.vlans !== undefined && (l.mode === undefined || l.mode === 'access')) {
      const vlanStr = String(l.vlans).trim();
      if (/^\d+$/.test(vlanStr)) {
        matchedNet = netByVlan.get(Number(vlanStr));
        if (matchedNet) link.network = matchedNet.id;
      }
    }
    const resolvedColor = l.color ?? matchedNet?.color;
    if (resolvedColor !== undefined) link.color = resolvedColor;

    if (l.label !== undefined) link.label = l.label;
    if (l.note !== undefined) link.note = l.note;
    if (l.custom_fields !== undefined) link.customFields = l.custom_fields;
    if (l.sections !== undefined) link.sections = l.sections as any;
    return link;
  });

  const topology: Topology = {
    version: 2,
    name: raw.name,
    theme: raw.theme,
    ...(raw.profile !== undefined ? { profile: raw.profile } : {}),
    ...(raw.density !== undefined ? { density: raw.density } : {}),
    ...(raw.scale !== undefined ? { scale: raw.scale } : {}),
    ...(networks.length > 0 ? { networks } : {}),
    zones,
    devices,
    links,
  };
  if (raw.description !== undefined) topology.description = raw.description;
  if (raw.hero !== undefined) topology.hero = raw.hero;
  if (raw.author !== undefined) topology.author = raw.author;
  if (raw.revision !== undefined) topology.revision = raw.revision;
  if (raw.date !== undefined) topology.date = raw.date;
  if (raw.about !== undefined) topology.about = raw.about;
  if (raw.watermark !== undefined) topology.watermark = raw.watermark;
  if (raw.inspector !== undefined) topology.inspector = raw.inspector;
  if (raw.title_block !== undefined) {
    topology.titleBlock = {
      title: raw.title_block.title ?? raw.name,
      author: raw.title_block.author ?? raw.author,
      date: raw.title_block.date ?? raw.date,
      revision: raw.title_block.revision ?? raw.revision,
      ...(raw.title_block.logo !== undefined ? { logo: raw.title_block.logo } : {}),
    };
  } else if (raw.author !== undefined || raw.revision !== undefined || raw.date !== undefined) {
    topology.titleBlock = {
      title: raw.name,
      ...(raw.author !== undefined ? { author: raw.author } : {}),
      ...(raw.date !== undefined ? { date: raw.date } : {}),
      ...(raw.revision !== undefined ? { revision: raw.revision } : {}),
    };
  }
  return topology;
}

function mustParse(raw: string | { device: string; port?: string | undefined }): { device: string; port?: string } {
  const parsed = parseEndpoint(raw);
  if (!parsed.ok) throw new Error(`normalize called on invalid endpoint: ${parsed.reason}`);
  return parsed.endpoint;
}
