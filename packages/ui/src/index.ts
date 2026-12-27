// Marrow UI — the public React interface (ADR-0019): MarrowEmbed, CableBadge,
// DeviceLink, VlanBadge, NetworkTable, DeviceCard, PortStrip. The same sources
// are copied into consumer codebases by the shadcn registry
// (scripts/build-registry.mjs).

export { cn, type DeviceStatus, type LinkMode } from './lib/utils.js';

export { MarrowEmbed, type MarrowEmbedProps } from './components/topology-canvas.js';

export { CableBadge, type CableBadgeProps } from './components/cable-badge.js';

export { DeviceLink, type DeviceLinkProps } from './components/device-link.js';

export {
  VlanBadge,
  NetworkTable,
  type NetworkEntry,
  type VlanBadgeProps,
  type NetworkTableProps,
} from './components/vlan-badge.js';

export {
  DeviceCard,
  type DeviceCardProps,
  type DeviceInterfaceItem,
  type DeviceSpecItem,
} from './components/device-card.js';

export {
  PortStrip,
  type PortStripProps,
  type SwitchPortItem,
} from './components/port-strip.js';
