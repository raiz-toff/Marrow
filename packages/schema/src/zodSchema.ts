import { z } from 'zod';
import {
  COLLAPSE_MODES,
  DENSITIES,
  DEVICE_HARDWARE_FORM_FACTORS,
  DEVICE_HARDWARE_KINDS,
  DEVICE_STATUSES,
  LACP_MODES,
  LINK_KINDS,
  LINK_MODES,
  LINK_SPEEDS,
  LINK_STATUSES,
  POE_MODES,
  ROUTING_PROTOCOLS,
  THEMES,
  TIERS,
  TOPOLOGY_PROFILES,
  TUNNEL_ENCAPS,
  WATERMARK_MODES,
  WATERMARK_CASINGS,
  WATERMARK_FONTS,
} from '@marrow/model';

const asEnum = <T extends string>(values: readonly T[]) => z.enum(values as unknown as [T, ...T[]]);
const hexColorSchema = z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Use a hex color such as "#38bdf8"');

const watermarkSchema = z.strictObject({
  enabled: z.boolean().default(true),
  mode: asEnum(WATERMARK_MODES).default('full'),
  opacity: z.number().min(0.01).max(0.5).optional(),
  casing: asEnum(WATERMARK_CASINGS).default('uppercase'),
  font: asEnum(WATERMARK_FONTS).default('sans'),
});

const endpointObjectSchema = z.strictObject({
  device: z.string(),
  port: z.string().optional(),
});

const endpointSchema = z.union([z.string(), endpointObjectSchema]);

const interfaceSchema = z.strictObject({
  name: z.string(),
  description: z.string().optional(),
  vlan: z.number().int().min(1).max(4094).optional(),
  ip: z.string().optional(),
});

const hardwareSchema = z.strictObject({
  kind: asEnum(DEVICE_HARDWARE_KINDS).default('ports'),
  preset: z.string().optional(),
  form_factor: asEnum(DEVICE_HARDWARE_FORM_FACTORS).optional(),
  u: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  slots: z.number().int().min(1).max(96).optional(),
  model: z.string().optional(),
  surface_color: hexColorSchema.optional(),
});

const networkSchema = z.strictObject({
  id: z.string(),
  name: z.string().optional(),
  vlan: z.number().int().min(1).max(4094).optional(),
  cidr: z.string().optional(),
  color: hexColorSchema.optional(),
  description: z.string().optional(),
});

const zoneSchema = z.strictObject({
  id: z.string(),
  name: z.string().optional(),
  parent: z.string().optional(),
  collapse: asEnum(COLLAPSE_MODES).default('auto'),
  accent: z.string().optional(),
  cidr: z.string().optional(),
  note: z.string().optional(),
});

const customFieldsSchema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]));

const customSectionContentSchema = z.union([
  z.string(),
  z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
  z.array(z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))),
]);

const customSectionsSchema = z.record(z.string(), customSectionContentSchema);

const deviceSchema = z.strictObject({
  id: z.string(),
  name: z.string().optional(),
  icon: z.string(),
  tier: asEnum(TIERS).optional(),
  zone: z.string().optional(),
  role: z.string().optional(),
  subtitle: z.string().optional(),
  tags: z.array(z.string().min(1)).max(8).optional(),
  status: asEnum(DEVICE_STATUSES).default('up'),
  mgmt_ip: z.string().optional(),
  ha_pair_with: z.string().optional(),
  hero: z.boolean().default(false),
  pin: z.strictObject({ x: z.number(), y: z.number() }).optional(),
  accent: z.string().optional(),
  note: z.string().optional(),
  config: z.string().optional(),
  interfaces: z.array(interfaceSchema).default([]),
  hardware: hardwareSchema.optional(),
  custom_fields: customFieldsSchema.optional(),
  sections: customSectionsSchema.optional(),
});

const linkSchema = z.strictObject({
  from: endpointSchema,
  to: endpointSchema,
  kind: asEnum(LINK_KINDS).optional(),
  speed: asEnum(LINK_SPEEDS).optional(),
  lag: z.string().optional(),
  mode: asEnum(LINK_MODES).optional(),
  vlans: z.union([z.string(), z.number().int()]).optional(),
  native_vlan: z.number().int().min(1).max(4094).optional(),
  encap: asEnum(TUNNEL_ENCAPS).optional(),
  protocol: asEnum(ROUTING_PROTOCOLS).optional(),
  lacp: asEnum(LACP_MODES).optional(),
  network: z.string().optional(),
  color: hexColorSchema.optional(),
  poe: z.union([z.boolean(), asEnum(POE_MODES)]).optional(),
  ssid: z.string().optional(),
  status: asEnum(LINK_STATUSES).default('up'),
  animated: z.boolean().default(false),
  label: z.string().optional(),
  note: z.string().optional(),
  custom_fields: customFieldsSchema.optional(),
  sections: customSectionsSchema.optional(),
});

const titleBlockSchema = z.strictObject({
  title: z.string().optional(),
  author: z.string().optional(),
  date: z.string().optional(),
  revision: z.string().optional(),
  logo: z.string().optional(),
});

const inspectorTabSchema = z.strictObject({
  id: z.string().min(1),
  label: z.string().min(1),
  target: z.enum(['device', 'edge', 'both']).default('device'),
  field: z.string().optional(),
  fields: z.array(z.string()).optional(),
  template: z.string().optional(),
});

const inspectorSchema = z.strictObject({
  tabs: z.array(inspectorTabSchema).default([]),
});

export const topologySchema = z.strictObject({
  marrow: z.number(),
  name: z.string().min(1),
  description: z.string().optional(),
  profile: asEnum(TOPOLOGY_PROFILES).optional(),
  author: z.string().optional(),
  revision: z.string().optional(),
  date: z.string().optional(),
  about: z.unknown().optional(),
  watermark: watermarkSchema.optional(),
  title_block: titleBlockSchema.optional(),
  inspector: inspectorSchema.optional(),
  theme: asEnum(THEMES).default('dark'),
  // no defaults: an undeclared density/scale stays undefined so build-wide
  // defaults (marrow.config.yaml `layout:`) can apply; layout resolves
  // whatever is still unset to standard / 1
  density: asEnum(DENSITIES).optional(),
  scale: z.number().min(0.4).max(2.5).optional(),
  hero: z.string().optional(),
  networks: z.array(networkSchema).default([]),
  zones: z.array(zoneSchema).default([]),
  devices: z.array(deviceSchema).default([]),
  links: z.array(linkSchema).default([]),
});

export type RawTopology = z.output<typeof topologySchema>;

/** JSON Schema artifact of the authoring format (embedded in the agent skill). */
export function topologyJsonSchema(): unknown {
  // io: 'input' — describe what an AUTHOR must write (defaulted fields are
  // optional), not the post-parse output shape where defaults look required.
  return z.toJSONSchema(topologySchema, { io: 'input' });
}
