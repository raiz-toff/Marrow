/**
 * @marrow/model — the normalized in-memory network. This is what the schema
 * package produces and what layout, lint, and the site compiler consume.
 * Semantics here are always DECLARED by the author (agent); nothing in the
 * model is inferred from names.
 */

export type Tier = 'core' | 'distribution' | 'access' | 'edge' | 'endpoint' | 'management';
export type DeviceStatus = 'up' | 'down' | 'degraded' | 'planned' | 'unknown';
export type LinkStatus = 'up' | 'down' | 'degraded' | 'planned';
export type LinkKind = 'copper' | 'fiber' | 'dac' | 'wireless' | 'virtual' | 'wan' | 'serial' | 'power' | 'console';
export type PoeMode = 'poe' | 'af' | 'at' | 'bt';
export type TopologyProfile = 'auto' | 'homelab' | 'campus' | 'wan-lab' | 'cloud';
/**
 * The link's LOGICAL function — what the cable carries — orthogonal to `kind`
 * (the physical medium). Drives the edge's symbol: access = plain line,
 * trunk = double rail, routed = L3 hop, peering = control-plane dots,
 * tunnel = overlay dash + lock, stack = backplane bar.
 */
export type LinkMode = 'access' | 'trunk' | 'routed' | 'tunnel' | 'peering' | 'stack';
/** Overlay/VPN encapsulation on a `tunnel` link. */
export type TunnelEncap = 'ipsec' | 'gre' | 'vxlan' | 'wireguard' | 'dmvpn' | 'mpls' | 'l2tp' | 'geneve' | 'ssl';
/** Routing / control-plane protocol on a `routed` or `peering` link. */
export type RoutingProtocol = 'ospf' | 'ebgp' | 'ibgp' | 'bgp' | 'eigrp' | 'isis' | 'rip' | 'static';
/** Aggregation control mode; pairs with `lag`. `on`/`static` = no protocol. */
export type LacpMode = 'active' | 'passive' | 'on' | 'static' | 'pagp';
export type LinkSpeed =
  | '10M'
  | '100M'
  | '1G'
  | '2.5G'
  | '5G'
  | '10G'
  | '25G'
  | '40G'
  | '100G'
  | '400G';
export type CollapseMode = 'auto' | 'open' | 'closed';
/** `auto` follows the viewer's OS colour scheme (and lets a host drive it). */
export type Theme = 'dark' | 'light' | 'auto';
export type Density = 'compact' | 'standard' | 'spacious';
export type DeviceHardwareKind =
  | 'ports'
  | 'patch-panel'
  | 'front-panel'
  | 'switch'
  | 'firewall'
  | 'router'
  | 'server'
  | 'nas'
  | 'pdu'
  | 'ups'
  | 'access-point'
  | 'ont';
export type DeviceHardwareFormFactor = 'rack-19in' | 'rack-10in' | 'desktop' | 'din-rail';

export interface DeviceHardware {
  kind: DeviceHardwareKind;
  preset?: string;
  formFactor?: DeviceHardwareFormFactor;
  u?: 1 | 2 | 3 | 4;
  slots?: number;
  model?: string;
  surfaceColor?: string;
}

export const DEVICE_HARDWARE_KINDS: readonly DeviceHardwareKind[] = [
  'ports',
  'patch-panel',
  'front-panel',
  'switch',
  'firewall',
  'router',
  'server',
  'nas',
  'pdu',
  'ups',
  'access-point',
  'ont',
];
export const DEVICE_HARDWARE_FORM_FACTORS: readonly DeviceHardwareFormFactor[] = [
  'rack-19in',
  'rack-10in',
  'desktop',
  'din-rail',
];
export type WatermarkMode = 'off' | 'minimal' | 'subtle' | 'blueprint' | 'full';
export type WatermarkCasing = 'uppercase' | 'sentence' | 'as-is';
export type WatermarkFont = 'mono' | 'sans';

export interface WatermarkConfig {
  enabled?: boolean;
  mode?: WatermarkMode;
  opacity?: number;
  casing?: WatermarkCasing;
  font?: WatermarkFont;
}

export const WATERMARK_MODES: readonly WatermarkMode[] = ['off', 'minimal', 'subtle', 'blueprint', 'full'];
export const WATERMARK_CASINGS: readonly WatermarkCasing[] = ['uppercase', 'sentence', 'as-is'];
export const WATERMARK_FONTS: readonly WatermarkFont[] = ['mono', 'sans'];

export const TIERS: readonly Tier[] = ['core', 'distribution', 'access', 'edge', 'endpoint', 'management'];
export const DEVICE_STATUSES: readonly DeviceStatus[] = ['up', 'down', 'degraded', 'planned', 'unknown'];
export const LINK_STATUSES: readonly LinkStatus[] = ['up', 'down', 'degraded', 'planned'];

/** Vertical rank per tier: smaller = higher on the page. */
export const TIER_RANK: Readonly<Record<string, number>> = {
  edge: 0,
  core: 1,
  distribution: 2,
  access: 3,
  endpoint: 4,
  management: 4,
};

/** Status severity, worst first: `down` 0 … `up` 4. */
export const STATUS_SEVERITY: Readonly<Record<DeviceStatus, number>> = { down: 0, degraded: 1, planned: 2, unknown: 3, up: 4 };

/** The more severe of two statuses (`a` on a tie). */
export function worseStatus<S extends DeviceStatus>(a: S, b: S): S {
  return STATUS_SEVERITY[b] < STATUS_SEVERITY[a] ? b : a;
}
export const LINK_KINDS: readonly LinkKind[] = [
  'copper',
  'fiber',
  'dac',
  'wireless',
  'virtual',
  'wan',
  'serial',
  'power',
  'console',
];
export const POE_MODES: readonly PoeMode[] = ['poe', 'af', 'at', 'bt'];
export const TOPOLOGY_PROFILES: readonly TopologyProfile[] = ['auto', 'homelab', 'campus', 'wan-lab', 'cloud'];
export const LINK_SPEEDS: readonly LinkSpeed[] = ['10M', '100M', '1G', '2.5G', '5G', '10G', '25G', '40G', '100G', '400G'];
export const LINK_MODES: readonly LinkMode[] = ['access', 'trunk', 'routed', 'tunnel', 'peering', 'stack'];
export const TUNNEL_ENCAPS: readonly TunnelEncap[] = ['ipsec', 'gre', 'vxlan', 'wireguard', 'dmvpn', 'mpls', 'l2tp', 'geneve', 'ssl'];
export const ROUTING_PROTOCOLS: readonly RoutingProtocol[] = ['ospf', 'ebgp', 'ibgp', 'bgp', 'eigrp', 'isis', 'rip', 'static'];
export const LACP_MODES: readonly LacpMode[] = ['active', 'passive', 'on', 'static', 'pagp'];
export const COLLAPSE_MODES: readonly CollapseMode[] = ['auto', 'open', 'closed'];
export const THEMES: readonly Theme[] = ['dark', 'light', 'auto'];
export const DENSITIES: readonly Density[] = ['compact', 'standard', 'spacious'];

export interface NetworkDef {
  id: string;
  name: string;
  vlan?: number;
  cidr?: string;
  color: string;
  description?: string;
}

export interface Zone {
  id: string;
  name: string;
  parent?: string;
  collapse: CollapseMode;
  accent?: string;
  cidr?: string;
  note?: string;
}

export interface Endpoint {
  device: string;
  port?: string;
}

export interface Link {
  /** Stable synthetic id: `<from>--<to>#<n>` in declaration order. */
  id: string;
  from: Endpoint;
  to: Endpoint;
  kind?: LinkKind;
  speed?: LinkSpeed;
  /** Links sharing a lag id between the same device pair render bundled. */
  lag?: string;
  /** Logical function (access/trunk/routed/tunnel/peering/stack) — drives the symbol. */
  mode?: LinkMode;
  /** VLANs carried (trunk) or the access VLAN — free-form set/range, e.g. "10,20,30-39". */
  vlans?: string;
  /** Native (untagged) VLAN on a trunk. */
  nativeVlan?: number;
  /** Overlay/VPN encapsulation — marks the link as a tunnel. */
  encap?: TunnelEncap;
  /** Routing / control-plane protocol on a routed or peering link. */
  protocol?: RoutingProtocol;
  /** Aggregation control mode; pairs with `lag`. */
  lacp?: LacpMode;
  /** Referenced network id from `networks:`. */
  network?: string;
  /** Resolved `#rrggbb` / `#rgb` cable stroke override (explicit or inherited from `networks:`). */
  color?: string;
  /** Power over Ethernet delivery standard (`poe` | `af` | `at` | `bt`). */
  poe?: PoeMode;
  /** Wireless SSID name (on `kind: wireless` links). */
  ssid?: string;
  status: LinkStatus;
  animated: boolean;
  label?: string;
  note?: string;
  customFields?: CustomFieldMap;
  sections?: CustomSectionMap;
}

export type CustomFieldValue = string | number | boolean;
export type CustomFieldMap = Record<string, CustomFieldValue>;
export type CustomSectionContent =
  | string
  | Record<string, CustomFieldValue>
  | Array<Record<string, CustomFieldValue>>;
export type CustomSectionMap = Record<string, CustomSectionContent>;

export interface DeviceInterface {
  name: string;
  description?: string;
  vlan?: number;
  ip?: string;
}

export interface Device {
  id: string;
  name: string;
  icon: string;
  tier?: Tier;
  zone?: string;
  role?: string;
  /** Optional second on-canvas line below device name (e.g. IP, ASN, or CPU/RAM summary). */
  subtitle?: string;
  /** Optional compact service/workload pills drawn below the label on canvas. */
  tags?: string[];
  status: DeviceStatus;
  mgmtIp?: string;
  haPairWith?: string;
  hero: boolean;
  pin?: { x: number; y: number };
  accent?: string;
  note?: string;
  config?: string;
  interfaces: DeviceInterface[];
  hardware?: DeviceHardware;
  customFields?: CustomFieldMap;
  sections?: CustomSectionMap;
  /** Synthetic collapse artifacts (never authored): the members this node stands in for. */
  stack?: { members: string[]; worstStatus: DeviceStatus };
}

export interface TitleBlock {
  title?: string;
  author?: string;
  date?: string;
  revision?: string;
  logo?: string;
}

export interface InspectorTabConfig {
  id: string;
  label: string;
  target?: 'device' | 'edge' | 'both';
  field?: string;
  fields?: string[];
  template?: string;
}

export interface InspectorConfig {
  tabs?: InspectorTabConfig[];
}

export interface Topology {
  version: 2;
  name: string;
  description?: string;
  profile?: TopologyProfile;
  theme: Theme;
  density?: Density;
  scale?: number;
  hero?: string;
  author?: string;
  revision?: string;
  date?: string;
  about?: unknown;
  watermark?: WatermarkConfig;
  titleBlock?: TitleBlock;
  inspector?: InspectorConfig;
  networks?: NetworkDef[];
  zones: Zone[];
  devices: Device[];
  links: Link[];
}

/**
 * THE canonical string order (ADR-0007: "sort everywhere order would be
 * arbitrary — by id, consistently"). UTF-16 code-unit comparison, the same
 * order a bare `Array.prototype.sort()` gives — never `localeCompare`, whose
 * result follows the process locale (`LANG=da_DK` sorts `aa` after `z`,
 * `lt_LT` sorts `y` before `j`) and would make output machine-dependent.
 * Use for every order that reaches compiled output or diagnostics.
 */
export function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** `compareIds` on the `id` field — `[...devices].sort(byId)`. */
export function byId(a: { readonly id: string }, b: { readonly id: string }): number {
  return compareIds(a.id, b.id);
}

// ─── Automated Privacy Redaction (Safe-to-Share Exports) ────────────────────

const SAFE_DOMAIN_TLDS = new Set([
  'lan',
  'local',
  'internal',
  'arpa',
  'corp',
  'lab',
  'home',
  'localhost',
  'test',
  'invalid',
  'example',
]);

const SENSITIVE_FIELD_RE =
  /\b(?:serial|service[ _-]?tag|asset[ _-]?tag|mac(?:[ _-]?addr(?:ess)?)?|bssid|public[ _-]?ip|wan[ _-]?ip|api[ _-]?key|token|secret|password|private[ _-]?key)\b/i;

function isPrivateOrDocIpv4(a: number, b: number, c: number): boolean {
  if (a === 10 || a === 127 || a === 0 || a >= 224) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // RFC 6598 Tailscale / CGNAT
  if (a === 169 && b === 254) return true; // Link-local
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  return false;
}

export interface Redactor {
  text(input: string): string;
  field(key: string, value: CustomFieldValue): CustomFieldValue;
}

/**
 * Deterministic redactor for safe public sharing (Reddit, GitHub, docs):
 * scrubs public IPv4/IPv6 addresses, real public domain names, Wi-Fi SSIDs,
 * MAC addresses, and sensitive custom fields while keeping RFC1918 / Tailscale
 * lab addressing and subdomain roles (`plex.redacted.com`) intact.
 */
export function createRedactor(knownSsids: readonly string[] = []): Redactor {
  const ipMap = new Map<string, string>();
  const domainMap = new Map<string, string>();
  const ssidMap = new Map<string, string>();
  const cleanSsids = [...new Set(knownSsids.map((s) => s.trim()).filter((s) => s.length >= 2))].sort(
    (a, b) => b.length - a.length,
  );
  cleanSsids.forEach((ssid, idx) => {
    ssidMap.set(ssid, cleanSsids.length === 1 ? 'Redacted-WiFi' : `Redacted-WiFi-${idx + 1}`);
  });

  const mapPublicIpv4 = (ip: string): string => {
    const hit = ipMap.get(ip);
    if (hit) return hit;
    const nextOctet = (ipMap.size % 250) + 1;
    const mapped = `203.0.113.${nextOctet}`;
    ipMap.set(ip, mapped);
    return mapped;
  };

  const mapRootDomain = (root: string): string => {
    const lower = root.toLowerCase();
    if (lower === 'example.com' || lower === 'example.org' || lower === 'example.net' || lower === 'redacted.com') {
      return lower;
    }
    const hit = domainMap.get(lower);
    if (hit) return hit;
    const mapped = domainMap.size === 0 ? 'redacted.com' : `redacted-${domainMap.size + 1}.com`;
    domainMap.set(lower, mapped);
    return mapped;
  };

  const text = (input: string): string => {
    if (!input) return input;
    let out = input;

    // 1. Replace known Wi-Fi SSIDs first
    for (const [ssid, replacement] of ssidMap) {
      out = out.split(ssid).join(replacement);
    }

    // 2. Scrub MAC addresses (aa:bb:cc:dd:ee:ff or aa-bb-cc-dd-ee-ff)
    out = out.replace(/\b(?:[0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}\b/g, '00:00:5e:00:53:xx');

    // 3. Scrub public IPv4 addresses (preserving optional /CIDR suffix)
    out = out.replace(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?=\b|\/)/g, (full, s1, s2, s3, s4) => {
      const [a, b, c, d] = [Number(s1), Number(s2), Number(s3), Number(s4)];
      if (a > 255 || b > 255 || c > 255 || d > 255) return full;
      if (isPrivateOrDocIpv4(a, b, c)) return full;
      return mapPublicIpv4(full);
    });

    // 4. Scrub global unicast IPv6 addresses (2000::/3 except 2001:db8::/32 documentation)
    out = out.replace(/\b([23][0-9a-fA-F]{3}:[0-9a-fA-F:]{2,})\b/g, (full) => {
      if (/^2001:0?db8:/i.test(full)) return full;
      return '2001:db8::redacted';
    });

    // 5. Scrub email addresses & real public FQDNs (keeping .lan, .internal, .local, .home.arpa)
    out = out.replace(/\b([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,12})\b/g, (_, _user, host: string) => {
      const parts = host.split('.');
      const tld = parts.at(-1)!.toLowerCase();
      if (SAFE_DOMAIN_TLDS.has(tld)) return `admin@${host}`;
      const root = parts.slice(-2).join('.');
      return `admin@${mapRootDomain(root)}`;
    });

    out = out.replace(/\b((?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+)([a-zA-Z]{2,12})\b/g, (full, prefix: string, tld: string) => {
      const lowerTld = tld.toLowerCase();
      if (SAFE_DOMAIN_TLDS.has(lowerTld)) return full;
      // Ignore common file/config extensions
      if (/^(?:yaml|yml|json|html|svg|png|jpg|css|mjs|cjs|tsx|jsx|mdx|conf|cfg|log|txt|exe|bat|cmd|service)$/i.test(lowerTld)) {
        return full;
      }
      const labels = `${prefix}${tld}`.split('.');
      // Avoid redacting Cisco subinterfaces like Gi0/1.10 or version strings
      if (labels.every((l) => /^\d+$/.test(l))) return full;
      const root = labels.slice(-2).join('.');
      const mappedRoot = mapRootDomain(root);
      const sub = labels.slice(0, -2);
      return sub.length > 0 ? `${sub.join('.')}.${mappedRoot}` : mappedRoot;
    });

    return out;
  };

  const field = (key: string, value: CustomFieldValue): CustomFieldValue => {
    if (SENSITIVE_FIELD_RE.test(key)) return 'REDACTED';
    return typeof value === 'string' ? text(value) : value;
  };

  return { text, field };
}

/** Return a deep-copied Topology with private details redacted. */
export function redactTopology(t: Topology): Topology {
  const ssids = t.links.map((l) => l.ssid).filter((s): s is string => typeof s === 'string' && s.trim() !== '');
  const r = createRedactor(ssids);

  const redactFields = (map: CustomFieldMap | undefined): CustomFieldMap | undefined => {
    if (!map) return undefined;
    const out: CustomFieldMap = {};
    for (const [k, v] of Object.entries(map)) out[k] = r.field(k, v);
    return out;
  };

  const redactSections = (sec: CustomSectionMap | undefined): CustomSectionMap | undefined => {
    if (!sec) return undefined;
    const out: CustomSectionMap = {};
    for (const [title, body] of Object.entries(sec)) {
      if (typeof body === 'string') out[r.text(title)] = r.text(body);
      else if (Array.isArray(body)) {
        out[r.text(title)] = body.map((row) => {
          const nextRow: Record<string, CustomFieldValue> = {};
          for (const [rk, rv] of Object.entries(row)) nextRow[rk] = r.field(rk, rv);
          return nextRow;
        });
      } else {
        const nextObj: Record<string, CustomFieldValue> = {};
        for (const [rk, rv] of Object.entries(body)) nextObj[rk] = r.field(rk, rv);
        out[r.text(title)] = nextObj;
      }
    }
    return out;
  };

  return {
    ...t,
    name: r.text(t.name),
    ...(t.description !== undefined ? { description: r.text(t.description) } : {}),
    ...(t.author !== undefined ? { author: r.text(t.author) } : {}),
    ...(t.titleBlock !== undefined
      ? {
          titleBlock: {
            ...t.titleBlock,
            ...(t.titleBlock.title !== undefined ? { title: r.text(t.titleBlock.title) } : {}),
            ...(t.titleBlock.author !== undefined ? { author: r.text(t.titleBlock.author) } : {}),
          },
        }
      : {}),
    ...(t.networks !== undefined
      ? {
          networks: t.networks.map((n) => ({
            ...n,
            name: r.text(n.name),
            ...(n.cidr !== undefined ? { cidr: r.text(n.cidr) } : {}),
            ...(n.description !== undefined ? { description: r.text(n.description) } : {}),
          })),
        }
      : {}),
    zones: t.zones.map((z) => ({
      ...z,
      name: r.text(z.name),
      ...(z.cidr !== undefined ? { cidr: r.text(z.cidr) } : {}),
      ...(z.note !== undefined ? { note: r.text(z.note) } : {}),
    })),
    devices: t.devices.map((d) => ({
      ...d,
      name: r.text(d.name),
      ...(d.role !== undefined ? { role: r.text(d.role) } : {}),
      ...(d.subtitle !== undefined ? { subtitle: r.text(d.subtitle) } : {}),
      ...(d.tags !== undefined ? { tags: d.tags.map((tag) => r.text(tag)) } : {}),
      ...(d.mgmtIp !== undefined ? { mgmtIp: r.text(d.mgmtIp) } : {}),
      ...(d.note !== undefined ? { note: r.text(d.note) } : {}),
      ...(d.config !== undefined ? { config: r.text(d.config) } : {}),
      interfaces: d.interfaces.map((itf) => ({
        ...itf,
        ...(itf.description !== undefined ? { description: r.text(itf.description) } : {}),
        ...(itf.ip !== undefined ? { ip: r.text(itf.ip) } : {}),
      })),
      ...(d.customFields !== undefined ? { customFields: redactFields(d.customFields)! } : {}),
      ...(d.sections !== undefined ? { sections: redactSections(d.sections)! } : {}),
    })),
    links: t.links.map((l) => ({
      ...l,
      ...(l.ssid !== undefined ? { ssid: r.text(l.ssid) } : {}),
      ...(l.label !== undefined ? { label: r.text(l.label) } : {}),
      ...(l.note !== undefined ? { note: r.text(l.note) } : {}),
      ...(l.customFields !== undefined ? { customFields: redactFields(l.customFields)! } : {}),
      ...(l.sections !== undefined ? { sections: redactSections(l.sections)! } : {}),
    })),
  };
}
