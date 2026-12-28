// Marrow UI — public React interface & shadcn registry entrypoints.

export { cn, type DeviceStatus, type LinkMode } from './lib/utils.js';

export {
  CAD,
  EiaRackEarSvg,
  HW_BEVEL,
  HW_STROKE,
  HW_STROKE_SUBTLE,
  HardwareCadDefs,
  RackCabinetSlotContext,
  SIGNAL_HEX,
  fromNetBoxDeviceType,
  getAnodizedSurfaceStyle,
  getEia310EarHoles,
  getHardwareCssVars,
  getRackVerticalMetrics,
  normalizeNetBoxMedia,
  sanitizeSvgId,
  type CanonicalPortMedia,
  type HardwareFace,
  type HardwareFormFactor,
  type NetBoxDeviceTypeInput,
  type NormalizedHardwareModule,
  type NormalizedNetBoxDevice,
  type PortAnchor,
  type PortAnchorMap,
  type PortNumberingOrder,
  type RackCabinetSlotContextValue,
  type RackUnitHeight,
} from './components/hardware-defs.js';

export {
  MarrowEmbed,
  type MarrowEmbedPreset,
  type MarrowEmbedProps,
  type MarrowEmbedSource,
} from './components/topology-canvas.js';

export {
  PortBank,
  PortGroup,
  computePortBankLayout,
  type BasePortProps,
  type PortGroupProps,
  type PortVlanPip,
} from './components/port-cassette.js';

export { Rj45Port, type Rj45PortProps } from './components/rj45-port.js';
export { SfpPort, type SfpPortProps } from './components/sfp-port.js';
export { QsfpPort, type QsfpPortProps } from './components/qsfp-port.js';
export { PonPort, type PonPortProps } from './components/pon-port.js';
export { ConsolePort, type ConsolePortProps } from './components/console-port.js';
export { UsbCPort, type UsbCPortProps } from './components/usb-c-port.js';
export { SerialPort, type SerialPortProps } from './components/serial-port.js';
export { PowerPort, type PowerPortProps } from './components/power-port.js';
export { WirelessPort, type WirelessPortProps } from './components/wireless-port.js';
export { VirtualPort, type VirtualPortProps } from './components/virtual-port.js';

export {
  ChassisBay,
  ChassisFrame,
  LcmScreenBay,
  PcieBracketBay,
  PsuModuleBay,
  StatusLedCluster,
  TwinHalfRackShelf,
  VentGrilleBay,
  resolveChassisEnvelope,
  type BaseBayPositionProps,
  type BayMeasureContext,
  type ChassisBayProps,
  type ChassisFrameProps,
  type HardwareBaySpec,
  type LcmScreenBayProps,
  type LedIndicatorItem,
  type PcieBracketBayProps,
  type PsuModuleBayProps,
  type StatusLedClusterProps,
  type VentGrilleBayProps,
} from './components/chassis-frame.js';

export {
  DriveBay,
  measureDriveBay,
  type DriveBayProps,
  type DriveFormFactor,
  type DriveHealthState,
  type DriveSledAssignment,
} from './components/drive-bay.js';

export {
  PatchPanel,
  resolvePatchPanelGeometry,
  type KeystoneMedia,
  type PatchPanelProps,
  type PatchPanelSlotAssignment,
} from './components/patch-panel.js';

export {
  SwitchUnit,
  resolveSwitchPortAnchors,
  type SwitchModuleSpec,
  type SwitchPortAssignment,
  type SwitchPreset,
  type SwitchUnitProps,
} from './components/switch-unit.js';

export {
  FirewallUnit,
  resolveFirewallPortAnchors,
  type FirewallPortAssignment,
  type FirewallPreset,
  type FirewallUnitProps,
} from './components/firewall-unit.js';

export {
  RouterUnit,
  type RouterPortAssignment,
  type RouterPreset,
  type RouterUnitProps,
} from './components/router-unit.js';

export {
  ServerUnit,
  type ServerPreset,
  type ServerUnitProps,
} from './components/server-unit.js';

export {
  NasUnit,
  type NasPreset,
  type NasUnitProps,
} from './components/nas-unit.js';

export {
  PduUnit,
  type PduOutletAssignment,
  type PduPreset,
  type PduUnitProps,
} from './components/pdu-unit.js';

export {
  UpsUnit,
  type UpsPreset,
  type UpsUnitProps,
} from './components/ups-unit.js';

export {
  BlankPanel,
  RackElevation,
  RackSlot,
  type BlankPanelProps,
  type RackCableLayerFilter,
  type RackCableRun,
  type RackElevationProps,
  type RackSlotProps,
} from './components/rack-elevation.js';

export {
  CABLE_MEDIA_CATALOG,
  CableBadge,
  CableSwatchSvg,
  formatPoeTier,
  normalizeCableMedia,
  type CableBadgeProps,
  type CableMedia,
  type CableMediaCatalogEntry,
  type CableMediaType,
} from './components/cable-badge.js';

export {
  PatchCord,
  resolvePatchCordPath,
  type FiberPolarity,
  type PatchConnectorType,
  type PatchCordProps,
  type PatchCordRouteGeometry,
} from './components/patch-cord.js';

export {
  CableLegend,
  NetworkLink,
  resolveNetworkLinkStyle,
  type CableLegendEntry,
  type CableLegendProps,
  type DiagramChipGlyph,
  type DiagramLinkKind,
  type DiagramLinkSpeed,
  type DiagramRoutingProtocol,
  type DiagramTunnelEncap,
  type NetworkLinkSpecInput,
  type ResolvedNetworkLinkStyle,
} from './components/network-link.js';

export {
  BreakoutHarness,
  type BreakoutHarnessProps,
  type BreakoutLaneSpec,
  type BreakoutPreset,
} from './components/breakout-harness.js';

export {
  LagBundle,
  type LagBundleProps,
  type LagMemberSpec,
} from './components/lag-bundle.js';

export {
  PinoutStrip,
  type PinoutStandard,
  type PinoutStripProps,
} from './components/pinout-strip.js';

export {
  DeviceNode,
  type DeviceNodePortSpec,
  type DeviceNodeProps,
  type DeviceRole,
} from './components/device-node.js';

export {
  AccessPoint,
  type AccessPointProps,
  type AccessPointVariant,
} from './components/access-point.js';

export {
  OntModem,
  type OntModemProps,
  type OntPreset,
} from './components/ont-modem.js';

export {
  VlanBadge,
  VlanTrunkBar,
  type VlanBadgeProps,
  type VlanTrunkBarProps,
  type VlanTrunkTag,
} from './components/vlan-badge.js';

export {
  InterfaceTag,
  type InterfaceTagProps,
} from './components/interface-tag.js';

export {
  SubnetBar,
  type SubnetBarProps,
  type SubnetSliceSpec,
} from './components/subnet-bar.js';
