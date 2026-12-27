# Marrow Network Diagram Component Library — Architecture & Taxonomy Blueprint

> **Scope & Design Contract**
> This document defines the complete visual expansion taxonomy and two-layer engineering foundation (`@marrow/design-system` + `@marrow/ui`) for Marrow's **centralized, drift-proof React Network Diagram Component Library**.
>
> - **100% Pure Declarative Network Diagramming**: Every component in this blueprint is a pure, deterministic visual diagramming primitive or schematic. It excludes NSoT/IPAM database CRUD forms, live SNMP/Prometheus polling dashboards, and manual drag-and-drop canvas editors (`AGENTS.md`).
> - **Zero Visual Drift**: Offline `0-KB` compiled `.html` diagrams (`@marrow/render-svg`, `@marrow/site`), React 19 components (`@marrow/ui`), and `npx shadcn add` registry copies consume the exact same design tokens, CSS rules, and pure TypeScript SVG geometry generators (`DESIGN.md`, ADR-0020, ADR-0022).

---

## 1. Executive Vision & Hard Product Boundaries

Network engineering documentation spans far more than high-level node-and-line boxes. When an engineer writes a lab guide, campus cutover runbook, homelab rack build log, or cloud peering post-mortem, they repeatedly need visual schematics across five physical and logical scales:

1. **Port & Transceiver Scale (L1 Hardware)** — Which SFP28 cage holds an `OS2` `1310nm LR` optic with a blue `UPC` boot versus an `APC` green PON handoff, which RJ45 jacks deliver `802.3bt PoE++`, and which jacks are punched down on the rear but unpatched on the front?
2. **Cable, Breakout & Pinout Scale (L1 Wiring)** — How does a `100G QSFP28` port fan out via an `MPO-12 Type B` harness into `4× 25G SFP28` lanes, how are two `10G` strands bound into an `LACP` bond, and how are `T568B`, `T568A`, or Cisco rollover console pins terminated?
3. **Chassis & Rack Elevation Scale (19" Enterprise & 10" Mini Homelab)** — Where do switches, keystone patch panels, LGX fiber trays, half-width mini-PC HA pairs, 2U ZFS NAS bays, and rear IEC `C13/C19` PDUs sit across `Front | Back` rack faces without patch-cord hairballs?
4. **Logical L2 / L3 / Overlay Scale** — Which VLANs ride tagged versus native on an `802.1Q` / `QinQ` trunk, how do `CARP`/`VRRP`/`MLAG` pairs share a floating VIP, and how does a `WireGuard` or `VXLAN` overlay tunnel nest inside physical underlay MTU?
5. **Packet Path, Subnet Geometry & Policy Flow Scale** — What exact multi-hop chain connects `SW02:01 → PBX02:01 → PatchPanel A:01 → Floorbox FB04 → Desk DP05`, how is a `/21` CIDR block partitioned proportionally, and where does a firewall `DNAT` or `DROP` a packet?

### Hard In-Scope vs. Out-of-Scope Matrix

| Dimension | In Scope (Pure Declarative Diagramming) | Out of Scope (Non-Diagramming Platforms) |
| :--- | :--- | :--- |
| **Data Source** | Static TypeScript props, MDX blocks, or normalized Marrow YAML (`@marrow/model`). | SQL/SQLite IPAM CRUD forms, NetBox API mutation tables, user auth. |
| **Interactivity** | Progressive disclosure: port/hop focus, `Front \| Back` face flip, `Data \| Power` layer filter, VLAN spotlight, inspector trace. | Drag-and-drop node placement, freehand cable drawing, browser YAML form builders. |
| **Status & Metrics** | Declared operational states (`up`, `degraded`, `down`, `planned`, `unknown`) and static design specs (`10G`, `PoE++`, `MTU 9000`, `-2.4 dBm`). | Live WebSocket/SNMP polling, Prometheus time-series sparklines, streaming log tails. |
| **Distribution** | Offline single-file `.html` / SVG blueprints + `@marrow/ui` React 19 package + self-contained `shadcn` registry (`registry.json`). | Heavy third-party React canvas engines (`reactflow`, `cytoscape`, `d3-force`) in `@marrow/ui`. |

---

## 2. Engineering Visual Standards Encoded in the Library

Every physical and logical visual in Marrow encodes real telecommunications and IETF/IEEE standards while obeying `DESIGN.md` restraint (**neutral zinc/stone surfaces first; colour strictly as a crisp `2px` collar, `6–8px` dot, or `1.5–3px` cable stroke — never a full-surface wash**).

### 2.1 Optical Fiber & Connector Standards (`TIA-598-C`)

| Standard / Identifier | Physical Meaning | Canonical Visual Signal in Marrow |
| :--- | :--- | :--- |
| **`OS2`** | Single-mode fiber (`9/125 µm`, `1310/1550 nm`, long-haul / PON / campus) | Warm yellow media stroke/collar (`--media-os2: #eab308` dark / `#ca8a04` light) |
| **`OM1` / `OM2`** | Legacy multimode (`62.5/125` or `50/125 µm`, LED/VCSEL) | Amber-orange media collar (`--media-om1: #d9711f`) |
| **`OM3` / `OM4`** | Laser-optimized `50/125 µm` (`850 nm` `10G/25G/100G SR`) | Marrow Brand Aqua / Glacier (`--m-accent: #19A9B8` dark / `#0B7480` light); optional `om4-violet` bail dot for European DC distinction |
| **`OM5`** | Wideband multimode (`SWDM4` `850–953 nm`) | Leaf-lime media collar (`--media-om5: #84cc16` dark / `#4d7c0f` light) |
| **`UPC` Polish** | Ultra Physical Contact (`0°` flat ferrule end-face) | Night blue strain-relief boot / ferrule pip (`--boot-upc: #58a9e9` dark / `#0a71b1` light) |
| **`APC` Polish** | Angled Physical Contact (`8°` angled ferrule — PON / FTTH / RFoG; never mate with UPC) | Leaf green strain-relief boot + angled ferrule slash (`--boot-apc: #4cbc64` dark / `#1f883d` light) |
| **`TIA-598-C` 12-Strand** | Internal loose-tube / MPO strand sequence `1..12` | `1:Blue`, `2:Orange`, `3:Green`, `4:Brown`, `5:Slate`, `6:White`, `7:Red`, `8:Black`, `9:Yellow`, `10:Violet`, `11:Rose`, `12:Aqua` (scoped strictly to `<FiberPolarityMap />`) |

### 2.2 Copper Pinout, PoE & High-Speed Media Standards

| Standard / Identifier | Physical Meaning | Canonical Visual Signal in Marrow |
| :--- | :--- | :--- |
| **`T568B` / `T568A`** | `8P8C` (`RJ45`) twisted-pair termination (`Pins 1..8`); `A` and `B` swap Pairs 2 & 3 (Orange/Green) | Scoped to `<PinoutStrip />` using Marrow's RN/T568B pigment set (`#D9711F` orange, `#2E7D46` green, `#2B5799` blue, `#63452E` brown, `#F1EBDE` cream stripe) |
| **Rollover (`Console`)** | Out-of-band RS-232 serial console (`1→8, 2→7 … 8→1`) | Crossed symmetric fan in `<PinoutStrip standard="rollover" />`; `>_` serial glyph on `<PortJack kind="rj45-console" />` |
| **`IEEE 802.3af / at / bt`** | `PoE` (`15.4W`), `PoE+` (`30W`), `PoE++` (`60–90W` 4-pair) | Saffron (`--power: #f2af54` / `#b45309`) micro-bolt glyph (`af`: single bolt, `at`: bolt`+`, `bt`: twin bolt) |
| **`DAC` / `AOC`** | Passive/active twinax copper (`< 7m`) vs bonded active optical assembly | `DAC`: zinc-graphite bail + solid `3px` metallic casing; `AOC`: bonded optical boot without removable LC ferrule gap |

### 2.3 Mechanical Rack Standards (`EIA-310-E` 19-Inch vs. 10-Inch Mini Homelab)

Both enterprise racks and desktop `r/minilab` racks share **identical vertical geometry** (`1U = 44.45 mm` / `1.75"`, 3 mounting holes per U spaced `15.875 mm · 15.875 mm · 12.70 mm`) and differ only in horizontal rail aperture:

| Metric | `19-inch` Standard (`EIA-310`) | `10-inch` Mini Rack (Homelab Standard) | Marrow SVG World Units (`1px ≈ 1mm`) |
| :--- | :--- | :--- | :--- |
| **Outer Ear-to-Ear Width** | `482.6 mm` (`19.00"`) | `~254.0 mm` (`10.00"`) | **`528px`** (`19in`) vs **`300px`** (`10in`) |
| **Inner Faceplate Width** | `450.8 mm` (`17.75"` clear) | `~222.0 mm` (`~8.74"` clear) | **`480px`** (`19in`) vs **`252px`** (`10in`, `4px` grid) |
| **Mounting Ears (Left + Right)** | `2 × 15.9 mm` (`465.1 mm` hole pitch) | `2 × 16.0 mm` (`~236.5 mm` hole pitch) | **`2 × 24px`** rails with `3-hole` cage-nut matrix |
| **`1U` Faceplate + Cable Pitch** | `44.45 mm` (`1.75"`) | `44.45 mm` (`1.75"`) | **`44px`** faceplate + **`10px`** inter-U cable channel (`54px/U`) |
| **Left & Right Raceway Ducts** | Cabinet side cable channels | Open extrusion side channels | **`2 × 44px`** (`19in`) or **`2 × 28px`** (`10in`) vertical raceways |

---

## 3. Atomic Component Taxonomy Across Five Diagramming Dimensions

Components follow a strict 4-level composition hierarchy so complex rack elevations and L3 packet flows are built from the exact same primitives—never re-drawn ad hoc:

```mermaid
flowchart TD
  Tokens["@marrow/design-system (Tokens + Pure TS SVG Geometry)"]
  Atoms["Level 1: Hardware & Signal Atoms (PortJack, UtilityConnector, DriveBay, VlanBadge, CableBadge)"]
  Molecules["Level 2: Connectivity & Strip Molecules (PortGroup, PatchCable, BreakoutHarness, LagBundle, PinoutStrip, VlanTrunkBar)"]
  Organisms["Level 3: Chassis & Logical Organisms (SwitchFaceplate, PatchPanel, ServerFaceplate, HaPairGroup, EncapsulationStack, CidrBlockBar)"]
  Schematics["Level 4: Full Schematics & Rails (RackElevation 19in/10in, PortTraceRail, PacketHopRail, MicroTopology, TunnelOverlay, IngressFlow)"]

  Tokens --> Atoms
  Atoms --> Molecules
  Molecules --> Organisms
  Organisms --> Schematics
```

---

### 3.1 Dimension A — Physical Port, Jack & Transceiver Visuals (L1 Hardware Atoms)

Pure SVG vector silhouettes designed to read unmistakably at `50%` rack zoom and scale crisply to `400%` documentation close-ups without vendor-locked photorealistic bitmaps.

| Component (`registry slug`) | Variants & Archetypes | Visual Geometry & Pre-Attentive Signals (`DESIGN.md`) |
| :--- | :--- | :--- |
| **`<PortJack />`** (`port-jack`) | **Copper**: `rj45`, `rj45-shielded` (`10GBASE-T`), `rj45-console`<br>**Optical Cages**: `sfp`, `sfp+`, `sfp28`, `qsfp+`, `qsfp28`, `qsfp-dd`, `osfp`<br>**Fiber Adapters**: `lc-duplex`, `lc-simplex` (`BiDi`), `sc-simplex`, `sc-duplex`, `mpo-12`, `mpo-24` | • **`rj45`** (`12×11px`): Stepped T-keystone cutout; `latch="up" \| "down"` matches odd/even dual-row switch geometry; `rj45-shielded` adds a `1px` metallic inner collar; `rj45-console` adds a crisp `>_` micro-mark.<br>• **`sfp+`/`sfp28`** (`14×9.5px`) & **`qsfp28`/`qsfp-dd`** (`20×10px`): Landscape cage silhouette with inner lip and bail bar so optics separate instantly from copper jacks.<br>• **`lc-duplex`** (`11×11px`): Square housing with twin `r=1.6px` ceramic ferrule pips (`lc-simplex`/`BiDi` renders single centered WDM pip).<br>• **`mpo-12`/`mpo-24`** (`18×9px`): Keyed slot (`keyOrientation="up" \| "down"`) with 12-dot or `2×12` micro-ferrule array.<br>• **PoE & Speed Markers**: Saffron bolt (`af`/`at`/`bt`) and single solid status/VLAN dot (`zero` neon glow). |
| **`<TransceiverPlug />`** (`transceiver-plug`) | `empty`, `sr`, `lr`, `er`, `zr`, `bidi`, `pon-onu`, `dac`, `aoc`, `rj45-copper-sfp` | Optional plug overlay seated inside `<PortJack />` cages (or rendered standalone in BOM/optics diagrams):<br>• Renders bail-clasp handle + `2px` TIA-598-C media bar (`OS2` yellow, `OM3/OM4` aqua, `OM5` lime, `DAC` zinc) + `UPC` blue vs `APC` green boot tip.<br>• Optional `12px` `JetBrains Mono` callout chip (`10GBASE-LR · 1310nm`, `BiDi 1270/1330nm`, `-2.1 dBm`) in expanded/doc view. |
| **`<UtilityConnector />`** (`utility-connector`) | **RF**: `rp-sma`, `n-type`, `f-coax`<br>**Serial/OOB**: `usb-c`, `usb-a`, `db9-serial`, `ipmi-rj45`<br>**Power**: `iec-c13`, `iec-c14`, `iec-c19`, `iec-c20`, `nema-5-15r`, `nema-5-20r`, `dc-48v`, `dc-barrel` | • **`rp-sma`/`n-type`**: Concentric hex bulkhead + gold/saffron center pin; optional whip antenna stub (`45°` or `90°`).<br>• **`iec-c13`/`c14`**: Chamfered D-hexagon (`14×11px`) with 3 vertical blade cutouts.<br>• **`iec-c19`/`c20`**: Rectangular 20A high-load coupler (`16×12px`) with 3 horizontal blade cutouts.<br>• **`dc-48v`**: Paired `A / B` (`-48V / RTN`) screw-lug terminals for carrier/telecom shelves. |
| **`<DriveBay />`** (`drive-bay`) | `nvme-e1s`, `nvme-u2`, `ssd-2.5`, `hdd-3.5` (`horizontal` \| `vertical`) | Clean hot-swap sled rectangle (`--bg-raise` body, `1px` `--line-strong` latch handle, single `r=2px` status dot `--up`/`--degraded`/`--down`, optional tabular bay index `0..7` or capacity token `16TB`). Zero skeuomorphic screw clutter. |
| **`<PcieBracket />`** (`pcie-bracket`) | `full-height`, `low-profile`, `ocp-3.0` | Rear-chassis expansion slot frame (`1px` `--line-strong` bracket + vent perforations) that composes any `<PortJack />` array (e.g., `2× SFP28` Mellanox ConnectX-6, `4× 2.5GbE` Intel i226, or external SAS HBA). |

#### The 4-State Pre-Attentive Port Fill Hierarchy

Every `<PortJack />` across faceplates and rack elevations encodes four physical states without text labels:

1. **`unwired`** (Front & Rear empty): Recessed `--line` fill (`#e2e2de` light / `#27272a` dark). Visually recedes so populated ports pop immediately.
2. **`rear-only`** (Rear keystone/punchdown terminated to wall jack, front unpatched): Solid `--ink` fill **without** a front drop-cord—instantly signaling *"field cable lands here, free to patch."*
3. **`patched`** (Resting active connection): Solid `--ink` fill + quiet `1px` `--line-strong` drop-cord into the U-slot collector channel.
4. **`trace-peer` vs. `focal`**: Peer ports in an active device/VLAN trace fill **`--m-accent` / Night** (`#19A9B8` / `#58a9e9`), while the **single hovered or inspected port** receives Marrow's **one Saffron focal highlight** (`#f2af54` + `2px` rounded pill halo around port number and jack, honoring `DESIGN.md` §2).

---

### 3.2 Dimension B — Wiring, Cable Media, Breakout & Pinout Visuals (L1 Connectivity)

| Component (`registry slug`) | Purpose & Physical Domain | Visual Mechanics & Anti-Spaghetti Rules |
| :--- | :--- | :--- |
| **`<PatchCable />`** (`patch-cable`) | Point-to-point orthogonal or inline patch cord (`copper`, `fiber`, `dac`, `aoc`, `console`, `power`). | Uses Marrow's shared quadratic-fillet Manhattan router (`BEND_RADIUS = 8px`, `4px` at port drops). Stroke width encodes speed (`1.5px` `<=1G`, `3px` `10G/25G`, `4.5px` `40G–400G`); double-rail inner slot (`--bg` cutout) encodes `802.1Q` trunking. Replaces legacy `<CableBadge />` Tailwind colors with canonical CSS variables. |
| **`<RacewayBus />`** (`raceway-bus`) | Multi-cord orthogonal rack collector trunk & vertical duct router. | **Zero Faceplate Crossings**: Every port drops `6px` into its U-slot's `10px` inter-U horizontal channel, merges via `r=4px` fillets onto one shared collector bus, and routes into the Left or Right Vertical Raceway Duct. Concurrent trunks partition X-lanes (`4.5px` pitch) via **1D interval-graph coloring** (shortest vertical spans innermost) so 48 cables between `SW01` and `PatchPanel A/B` draw as 2 crisp `1.75px` collector lines instead of 48 overlapping wires. Includes cross-face (`⇢ Back · sw02:01`) and out-of-rack (`⇡ WAN / Room SA`) bulkhead pills. |
| **`<BreakoutHarness />`** (`breakout-harness`) | `1 → N` high-speed optical or twinax breakout assembly (`QSFP28 → 4×SFP28`, `QSFP-DD → 4×100G / 8×50G`, `MPO-12 → 6×LC Duplex`). | Renders primary trunk stem (`4.5px`), compact splitter boot capsule (`rx=6px`, labeled `MPO-12 → 4×25G`), and `N` deterministic filleted fan-out branches (`1.75px`) with tabular lane tags (`Ch 1..4` or `:1..:4`). |
| **`<LagBundle />`** (`lag-bundle`) | `802.3ad LACP` / static port-channel / Linux `bond0` multi-strand group (`2–8` member links). | Draws `N` parallel member strands (`1.5px`, `4px` spacing) encircled at midpoint by an oblong **aggregation collar ring** (`rx=9999px`, `--panel` fill, `1px` `--line-strong` border, `po1 · 2×10G LACP` mono pill). Individual degraded/down member strands show Ember/Saffron dashes inside the healthy bundle! |
| **`<PowerWhipPair />`** (`power-whip`) | Redundant `Feed A / Feed B` AC/DC power delivery (`Server PSU 1/2 ↔ PDU-A/B ↔ UPS-A/B`). | Renders isolated `Feed A` (Saffron `--power` solid `2px`) and `Feed B` (neutral `--ink-dim` dashed `2px`) paths with coupler chips (`C14 → C13 · 215W`). Toggles cleanly via `Data \| Power` layer filter so power whips never clutter front data trunks. |
| **`<WirelessLinkArc />` & `<WanSerialLink />`** (`wireless-arc`, `wan-link`) | RF PtP/mesh links (`Wi-Fi 7`, `60 GHz bridge`, `5G WWAN`) & WAN demarcation transitions. | Gentle quadratic arc (`--dash-wireless: 3 5`, round caps) + compact RF glyph pill (`6 GHz · -52 dBm`), plus crisp vector stepped-`Z` DTE/DCE WAN handoff line for CCNA and ISP demarcation diagrams. |
| **`<PinoutStrip />`** (`pinout-strip`) | Educational & field-reference `8P8C` (`RJ45`) wire-pair termination diagram (`T568B`, `T568A`, `crossover`, `rollover`, `poe-mode-a-b`). | Plug A (`Pins 1..8` with latch orientation marker) → 8 deterministic conductor paths (`stroke-width: 3px`, striped dash overlay on `White/*` conductors using RN/T568B pigments `#D9711F`, `#2E7D46`, `#2B5799`, `#63452E`, `#F1EBDE`) → Plug B (`Pins 1..8`), with twisted-pair bracket annotations (`Pair 1..4`, `Tx+/Tx-`, `Rx+/Rx-`, `BI_DA..DD`). |
| **`<FiberPolarityMap />`** (`fiber-polarity`) | Optical Tx/Rx crossover & multi-fiber MPO polarity schematic (`duplex-a-b`, `duplex-a-a`, `mpo-type-a`, `mpo-type-b`, `mpo-type-c`). | Shows laser `Tx ▸` to photodiode `▸ Rx` optical path across adapters/cassettes: `LC Duplex A-to-B` crossover (`A1→B2, A2→B1`), `MPO-12 Type B` (`Key-Up ⇄ Key-Up`, `1→12 .. 12→1` reversed), and `Type C` pairwise adjacent flip (`1↔2, 3↔4`) using TIA-598-C 12-strand colors. |

---

### 3.3 Dimension C — Chassis Faceplates, Modular Slots & Rack Elevations (19" & 10" Homelab)

| Component (`registry slug`) | Archetype Presets & Scope | Mechanical Layout & `DESIGN.md` Restraint |
| :--- | :--- | :--- |
| **`<PortGroup />`** (`port-group`) | `1x8-keystone`, `2x6-switch`, `2x12-switch`, `2x8-sfp+`, `2x2-uplink`, `1x4-qsfp` | Deterministic grid of `<PortJack />` atoms with configurable `numbering` (`odd-even` top/bottom, `row-major`, `one-based` or `zero-based`), `JetBrains Mono` `9.5px` world-space silkscreen indices, and `8px` inter-block proximity gaps (no heavy nested boxes). |
| **`<SwitchFaceplate />`** (`switch-faceplate`) | `switch-8x-rj45-2x-sfp+` (`10in` / compact)<br>`switch-16x-sfp+` (MikroTik CRS317)<br>`switch-16x-poe-2x-sfp+` (UniFi Pro Max 16)<br>`switch-24x-rj45-4x-sfp+`<br>`switch-48x-rj45-4x-sfp28`<br>`spine-32x-qsfp28` + custom `portGroups` | Evolves `<PortStrip />` into two render densities from one prop contract:<br>• `density="blueprint"` (`480×44px` `19in` or `252×44px` `10in` SVG): Exact mechanical bezel proportions (left status/LCM bezel, center copper groups, far-right optical uplinks + `mgmt`/`console`).<br>• `density="compact"`: Responsive standalone card for MDX docs with progressive-disclosure 1-line hovered port footer (`Port 05 · truenas:sfp0 · VLAN 20 · 10G`). |
| **`<PatchPanel />` & `<FiberPatchTray />`** (`patch-panel`, `fiber-patch-tray`) | `patch-12x-rj45-10in`, `patch-24x-rj45` (`3×8`), `patch-48x-rj45` (`2×24`), `patch-24x-lc`, `lgx-3x-cassette` (`3× MPO-to-12×LC`) | Models passive `Front ⇄ Rear` 1:1 (keystone) or `1:N` (MPO cassette) L1 hardware. Supports `face="front"` (jacks + printable port ID strip) and `face="back"` (110/Krone punchdown blocks or rear MPO trunk bulkhead sockets), rendering the 4-state `rear-only` vs `patched` fill hierarchy automatically. |
| **`<RouterAppliance />`, `<ServerFaceplate />`, `<UpsPduFaceplate />`** (`appliance-faceplate`) | `gateway-1u` (OPNsense / enterprise router)<br>`half-rack-mini` (Protectli / Minisforum MS-01 / NUC)<br>`nas-2u-8bay`, `nas-2u-12bay`, `server-1u-4nvme`, `server-2u`, `gpu-server-4u`<br>`pdu-1u-12x-c13`, `ups-2u-lcd` | Full `Front \| Back` dual-face support:<br>• **`Front`**: Clean appliance bezel + WAN/LAN ports (`RouterAppliance`); `<DriveBay />` matrices + power dot (`ServerFaceplate`); quiet monochrome status readout + battery/load bar (`UpsPduFaceplate`).<br>• **`Back`**: Dual PSU `C14`/`C20` inlets + IPMI + `<PcieBracket />` NIC cages (`ServerFaceplate`); banked `IEC C13/C19` or `NEMA` outlets (`UpsPduFaceplate`). |
| **`<RackSlot />`** (`rack-slot`) | `1U`..`4U` chassis wrapper<br>**Fillers**: `blank-1u`, `brush-1u`, `vented-1u`, `cable-mgr-24`<br>**Sub-U Shelf**: `half-rack-shelf` (`left` + `right` twin bay) | • Wraps any faceplate in left/right `24px` mounting ears with the EIA-310 `3-hole` cage-nut dot matrix and rotated `-90°` short-ID tag (`SW01`, `FPP01`).<br>• **Restraint-First Selection**: Selecting a slot fills **only the two `24px` mounting ears** in `--m-accent` / Night with `--bg` cage-nut dots + `1.5px` faceplate outline—never washing `480px` of metal in bright blue.<br>• **Half-Rack `1U` Shelf**: Mounts two compact homelab appliances side-by-side in `1U` (`fw-01` + `fw-02` CARP firewalls or `pve-01` + `pve-02` nodes, `236px` each).<br>• **Empty & Filler Us**: Faint `1px` `--line` rail guides (zero drag-and-drop `+` buttons!); explicit `blank-1u` / `brush-1u` fillers use `15%` `45°` neutral `--hatch`. |
| **`<RackElevation />`** (`rack-elevation`) | **19" Enterprise/Lab**: `48U`, `42U`, `24U`, `18U`, `12U`<br>**10" Mini Homelab**: `12U`, `10U`, `8U`, `6U` (`width="10in"`)<br>**Views**: `front`, `back`, `split` (Front & Back side-by-side) | Complete cabinet schematic combining:<br>1. Detached **external left U-ruler** (`16px` outside cabinet wall so left-duct cables never collide with `Figtree` `12px` `tabular-nums` U labels; `bottom-up` `1..42` default or `top-down`).<br>2. Depth-aware ghosting (`face: 'back'` TOR switches/PDUs render as quiet `22%` dashed silhouettes on `Front`, and interactive faceplates on `Back`).<br>3. Segmented `Front \| Back \| Split` and `Data \| Power` controls + `<RacewayBus />` collector trunks + VLAN spotlight sync. |

---

### 3.4 Dimension D — Logical L2 / L3 / Overlay Topology Primitives

| Component (`registry slug`) | Network Domain | Declarative Structure & Visual Semantics |
| :--- | :--- | :--- |
| **`<MicroTopology />`** (`micro-topology`) | Zero-iframe inline topology block (`2–12` nodes) for MDX articles, runbooks, and PR diffs. | Generalizes `<DeviceLink />` beyond 2 nodes into deterministic, zero-JS-pan-zoom SVG schematics (`preset`: `'linear' \| 'hub-spoke' \| 'spine-leaf' \| 'ha-triangle' \| 'ring'`). Enforces Tier-1 scan limit (`icon + 1-line name + status dot`, optional `1-line` mono port/CIDR chip on edges). |
| **`<ZoneContainer />`** (`zone-container`) | `VLAN` domain, `Firewall Security Zone`, `VRF` table, `BGP ASN`, or `Cloud VPC / Subnet / AZ`. | Concentric `20px` outer / `12px` nested frame (`1px` solid `--line` for physical/site boundaries; `1px` dashed `--line-strong` for logical VRF/ASN/Cloud boundaries) with top-left `12px` title + `JetBrains Mono` CIDR/ASN token and a single `6px` OKLCH accent dot—zero heavy colored background fills. |
| **`<HaPairGroup />`** (`ha-pair-group`) | `CARP`, `VRRP`, `HSRP`, `Keepalived`, or `MLAG / vPC` redundant device pair. | Pairs Primary (`Active` / `Master`) and Secondary (`Standby` / `Peer`) nodes inside a subtle shared bracket with:<br>• Dedicated horizontal state-sync link (`pfsync` / `peer-link` DAC).<br>• Centered floating **Virtual IP (`VIP`) capsule** (`VIP 10.10.10.1 · VHID 1`) anchored at the shared gateway tee. |
| **`<VlanTrunkBar />`** (`vlan-trunk-bar`) | `IEEE 802.1Q` trunk, `802.1ad QinQ` (`S-Tag` / `C-Tag`) double-tagged service link, & `STP` port state. | Compact horizontal bar splitting **Native / Untagged (`PVID`)** on the left from **Allowed Tagged VLANs** (`10`, `20`, `30`, `40–45`) on the right via a `1px` hairline, with each VLAN carrying its exact `networks:` OKLCH dot. Optional outer `S-VLAN` wrapper frame for `QinQ` and `STP` state token (`ROOT`, `FWD`, or Ember `BLK ×` loop-guard cut mark). |
| **`<EncapsulationStack />`** (`encapsulation-stack`) | Protocol header nesting & MTU budget breakdown (`VXLAN`, `WireGuard`, `IPsec ESP`, `GRE`, `MPLS`, `PPPoE`, `QinQ`). | Proportional horizontal nested header strip (`Outer L2 [14B]` → `Outer IP [20B]` → `UDP 4789 [8B]` → `VXLAN VNI 20010 [8B]` → `Inner Payload [1450B]`), computing and displaying exact **`Wire MTU` vs. `Payload MSS/MTU`** (`1550B jumbo` or `1420B clamped`) in tabular `JetBrains Mono`. Neutral zinc cells with `--m-accent` border on the active encapsulation header only. |
| **`<TunnelOverlay />`** (`tunnel-overlay`) | Underlay-vs-Overlay two-plane diagram (`Tailscale / WireGuard mesh`, `IPsec Site-to-Site`, `EVPN-VXLAN VTEPs`, `SR-MPLS`). | Upper plane draws the logical encrypted tunnel (`--dash-tunnel: 9 6` + padlock chip `WG · 100.64.0.0/10`) directly between tunnel endpoints; lower plane draws the physical L3 transit hops (`ONT → ISP → IX → Cloud VPS`) connected vertically by faint `1px` projection hairlines at the tunnel VTEPs/endpoints. |

---

### 3.5 Dimension E — Packet Path, Subnet Geometry & Policy Flow Diagrams

| Component (`registry slug`) | Network Domain | Declarative Structure & Visual Semantics |
| :--- | :--- | :--- |
| **`<PortTraceRail />`** (`port-trace-rail`) | End-to-end physical L1 multi-hop cable path (`Switch → Cable Mgr → Patch Panel → Floorbox → Endpoint`). | Built on Marrow's **`1px` continuous spine rail** (zero nested card boxes!):<br>• Vertical (inspector/sidebar) or horizontal (wide doc figure) orientation.<br>• Each hop node along the `1px` `--line` spine shows at most **3 scan points**: `(1)` status/focus glyph (`●` origin/terminal, `↳` passive pass-through, `◉` Saffron focal port, `⇢` cross-room/external zone), `(2)` **`Device`** + mono `port`, `(3)` right-aligned media/VLAN token (`10G SFP+ · VLAN 20` or `Unpatched · → FB04/03`). |
| **`<PacketHopRail />`** (`packet-hop-rail`) | Logical L3/L4 packet walkthrough, `SNAT`/`DNAT` address translation, firewall policy decision (`ALLOW` / `DROP`), & `traceroute` path. | Shares the `1px` spine grammar with L3/L4 hop semantics:<br>• Hop nodes render device + ingress/egress interface (`igc0 → ix0.30`).<br>• Inline transformation pills along the spine show **`SNAT` / `DNAT`** (`203.0.113.10:443 ↦ 10.10.30.10:443`), **`VRF Leak`**, or **`Policy Verdict`** (`ALLOW` Leaf dot vs. terminal `DROP · Rule #42 No-WAN NVR` Ember `×` cap where the spine cleanly terminates). |
| **`<CidrBlockBar />`** (`cidr-block-bar`) | Proportional IPv4 / IPv6 address-space & VLSM subnet allocation geometry (`10.10.0.0/21`, `/56` IPv6 PD). | Replaces dense IP spreadsheets with a clean `12px`-radius proportional bar partitioned by exact power-of-two prefix widths (`/24` = `12.5%` of `/21`, `/26` = `25%` of `/24`). Allocated subnets show `1px` dividers + `6px` VLAN color dot + mono prefix; unallocated space uses neutral `45°` `--hatch`. Supports 1-level hierarchical zoom (`Supernet → Subnets`). |
| **`<PeeringCard />`** (`peering-card`) | `eBGP` / `iBGP` / `IXP Route-Server` / `OSPF Area` control-plane adjacency schematic. | Twin ASN/Area cards (`AS 64512 · Homelab Edge` ↔ `AS 13335 · Transit / IX`) linked by `--dash-peering` (`1.5 5` round dots) + `/31` or link-local transit IPs + compact directional route-policy pills (`⇢ Announce 203.0.113.0/24`, `⇠ Accept Default + BFD 50ms`). |
| **`<IngressFlow />`** (`ingress-flow`) | Reverse-proxy, DNS split-horizon, TLS termination, & Kubernetes/container service fan-out (`AdGuard → Traefik → Services`). | Left-to-right 3-stage pipeline schematic: `Client / DNS` → `Ingress Proxy (TLS :443)` → filleted `1 → N` host/path route branches (`immich.home.arpa → 10.10.30.12:2283`), carrying per-backend VLAN dots and protocol badges (`HTTP/3`, `gRPC`, `mTLS`, `TCP Passthrough`). |

---

## 4. Anti-Drift Two-Layer Foundation (`@marrow/design-system` + `@marrow/ui`)

### 4.1 Audit of Live Visual Drift in `@marrow/ui` Today (Why This Architecture Is Needed)

ADR-0022 eliminated visual drift *inside* the offline HTML compiler by unifying `@marrow/render-svg`, `@marrow/runtime`, and `@marrow/site` around `@marrow/visual`. However, because `scripts/build-registry.mjs` (ADR-0020) forbids `@marrow/*` imports inside copied `shadcn` registry components, `@marrow/ui` could not import `@marrow/visual`—and **visual drift has already begun across the first six React components**:

| Drift Category | Canonical Marrow `DESIGN.md` / `@marrow/visual` | Current Drift Observed in `packages/ui/src/components/*` |
| :--- | :--- | :--- |
| **Palette & Surfaces** | Neutral zinc/stone + 7 OKLCH tokens (`#4cbc64` Leaf, `#f2af54` Saffron, `#fc7145` Ember, `#19A9B8` Glacier, `#58a9e9` Night, `#71717a` Zinc). | `cable-badge.tsx` uses Tailwind `bg-emerald-500`, `bg-amber-500`, `bg-rose-500`, `bg-sky-500`, `bg-slate-400`, `border-purple-500`, `bg-indigo-500`. `device-link.tsx` duplicates `STATUS_LED` (`bg-emerald-500`) alongside `STATUS_COLOR` (`#4cbc64`). |
| **Minimum Font Size & Casing** | `12px` minimum across all UI chrome (`DESIGN.md` §3); sentence case everywhere (no tracked-out ALL-CAPS labels). | `cable-badge.tsx` uses `text-[9px]`, `text-[10px]`, `text-[10.5px]` and `uppercase` (`Trunk`, `Tunnel`); `topology-canvas.tsx` uses `text-[11px]`. |
| **Motion & Banned Effects** | Crisp `150ms`/`250ms` deceleration; flowing `--dash-flow` stroke offset; **no pulsing/bouncing** (`DESIGN.md` §4). | `cable-badge.tsx` renders `animate-ping` pulsing emerald circles (`lines 58, 95, 120`). |
| **Geometry Duplication Risk** | Single SVG path & proportion tables (`CHIP`, `PILL`, `BEND_RADIUS`, `edgePath`). | Without a shared pure-TS geometry layer, adding 25+ port, cable, faceplate, and rack components would force duplicate SVG path math in `@marrow/render-svg` (HTML strings) and `@marrow/ui` (React JSX). |

---

### 4.2 The Two-Layer Package Boundary

To guarantee **zero duplicate styling, zero duplicate SVG path math, `0-KB` React overhead in offline `.html` builds, AND 100% self-contained `npx shadcn add` installs**, Marrow splits visual primitives and React wrappers across a strict two-layer boundary:

```mermaid
flowchart TD
  Model["@marrow/model (Pure TS Domain Types: Device, Link, NetworkDef, Rack)"]
  DS["@marrow/design-system (0-Dep Tokens, CSS Vars, Pure TS SVG Geometry Builders)"]
  Visual["@marrow/visual (Scene Paint Fold & visualCss — re-exports @marrow/design-system tokens)"]
  RenderSvg["@marrow/render-svg (0-KB Offline HTML/SVG String Serializer)"]
  Runtime["@marrow/runtime (Vanilla ESBuild Client & Canvas 2D Renderer)"]
  Site["@marrow/site (Offline Single-File & Multi-Page HTML Compiler)"]
  UI["@marrow/ui (React 19 Declarative Diagram Components)"]
  Registry["scripts/build-registry.mjs (Inlines design-primitives.ts + cssVars into registry.json)"]

  Model --> DS
  DS --> Visual
  Visual --> RenderSvg
  Visual --> Runtime
  RenderSvg --> Site
  Runtime --> Site
  DS --> RenderSvg
  DS --> UI
  Model --> UI
  UI --> Registry
  DS --> Registry
```

#### Layer 1 — `@marrow/design-system` (`packages/design-system/`, Zero Runtime Dependencies)

A pure, side-effect-free TypeScript package (`"dependencies": {}` — zero React, zero Node `fs`, zero browser DOM globals) containing three sub-modules:

1. **`src/tokens.ts` & `src/css-vars.ts` (Single Token Source of Truth)**:
   - Owns the master `TOKEN_ROWS` table currently in `@marrow/visual/src/tokens.ts` (`--bg`, `--bg-raise`, `--panel`, `--line`, `--line-strong`, `--ink`, `--ink-dim`, `--ink-faint`, `--m-accent`, `--m-night`, `--ring`, `--up`, `--degraded`, `--down`, `--planned`, `--power`, edge widths, and pixel dash arrays), extended with:
     - Optical TIA-598-C media tokens (`--media-os2`, `--media-om1`, `--media-om3`, `--media-om5`, `--boot-upc`, `--boot-apc`).
     - Scoped T568A/B & TIA-598-C 12-strand conductor color maps (`T568_PINOUTS`, `TIA598_STRANDS`) typed specifically for `<PinoutStrip />` and `<FiberPolarityMap />`.
     - Concentric radii constants (`RADIUS = { xl: 20, lg: 12, sm: 8, full: 9999 }`) and rack mechanical constants (`RACK_19IN`, `RACK_10IN`).
   - Exports `shadcnCssVars()` to emit exact `light` and `dark` variable maps into `registry-item.json` so `npx shadcn add` injects Marrow's CSS custom properties into any consumer's `globals.css` automatically.
   - `@marrow/visual/src/tokens.ts` becomes a thin re-export of `@marrow/design-system/tokens`, keeping 100% backward compatibility with `@marrow/site`, `@marrow/runtime`, and all existing tests (`tokens.test.ts`, `parity.test.ts`).

2. **`src/svg-ast.ts` (Framework-Agnostic Deterministic SVG Primitive Tree)**:
   - Instead of returning raw HTML strings (which require `dangerouslySetInnerHTML` in React and block per-port React event handlers) or React JSX (which cannot run in `@marrow/render-svg`'s `0-KB` offline HTML compiler), every geometry generator returns a tiny, strongly typed value tree (`SvgNode`):

```ts
// packages/design-system/src/svg-ast.ts
export type SvgTag = 'svg' | 'g' | 'path' | 'rect' | 'circle' | 'line' | 'text' | 'defs' | 'pattern' | 'title';

export interface SvgNode {
  readonly tag: SvgTag;
  /** Stable deterministic key within parent (for React reconciliation & test selectors). */
  readonly key: string;
  /** Semantic hook (e.g. port id 'sfp1' or hop id 'patch-a:1') so React attaches click/hover/a11y handlers cleanly. */
  readonly slotId?: string;
  readonly attrs: Readonly<Record<string, string | number | undefined>>;
  readonly text?: string;
  readonly children?: readonly SvgNode[];
}
```

   - **Offline HTML Compiler Path (`@marrow/render-svg`)**: `serializeSvgNode(node)` folds `SvgNode` deterministically into minimal, escaped `<svg>` HTML strings with zero React dependency (`0 KB` client bundle bloat).
   - **React 19 Path (`@marrow/ui`)**: `<SvgTree node={node} slotProps={...} />` recursively maps `SvgNode` to native React `<svg>`, `<g>`, `<path>`, `<rect>`, and `<text>` elements—attaching keyboard focus (`tabIndex`, `aria-pressed`), `onPointerEnter`, and `onClick` callbacks directly to interactive `slotId` nodes (such as individual `<PortJack />` cells) with **zero `dangerouslySetInnerHTML`**!

3. **`src/geometry/*.ts` (Shared Pure Geometry Engines)**:
   - `geometry/fillet.ts`: Orthogonal polyline-to-quadratic-fillet path builder (`edgePath`, `midpoint`, `r2` rounding).
   - `geometry/ports.ts`: Vector path builders for every Dimension A `<PortJack />`, `<TransceiverPlug />`, `<UtilityConnector />`, `<DriveBay />`, and `<PcieBracket />`.
   - `geometry/cables.ts`: `<PatchCable />`, `<BreakoutHarness />`, `<LagBundle />`, `<PinoutStrip />`, `<FiberPolarityMap />`, and `<RacewayBus />` 1D interval-graph lane assignment.
   - `geometry/faceplates.ts`: Archetype resolvers (`switch-16x-sfp+`, `switch-24x-rj45-4x-sfp+`, `patch-24x-rj45`, etc.) and `19in` / `10in` `<RackElevation />` coordinate layout.
   - `geometry/logical.ts`: `<VlanTrunkBar />`, `<EncapsulationStack />` MTU math, `<CidrBlockBar />` prefix bit-width math, and `<PortTraceRail />` / `<PacketHopRail />` spine layout.

#### Layer 2 — `@marrow/ui` (`packages/ui/`) & Self-Contained `shadcn` Registry Bridge

- Inside the monorepo, `packages/ui/src/components/*.tsx` are thin (`60–140` line), accessible React 19 components that import types, tokens, and `build*Geometry()` functions directly from `@marrow/design-system`.
- **Upgrading `scripts/build-registry.mjs` (Preserving ADR-0020 Single-Source Self-Containment)**:
  - No hand-copied files are ever committed to git.
  - During `npm run registry:build`, when `scripts/build-registry.mjs` encounters `import { ... } from '@marrow/design-system'` in a component, it bundles the reachable pure-TS `@marrow/design-system` functions into a generated registry sibling file `ui/design-primitives.ts` (`target: "components/marrow/design-primitives.ts"`), rewrites the import to `'./design-primitives.js'`, and populates `cssVars: shadcnCssVars()` on the emitted `registry-item.json`.
  - Every `npx shadcn add https://marrowdiagram.vercel.app/r/<component>.json` install remains **100% self-contained** (`react`, `lucide-react`, `clsx`, `tailwind-merge` only), while guaranteeing byte-for-byte visual parity with compiled Marrow HTML diagrams.

---

### 4.3 Declarative Prop Contract (1:1 Alignment with Marrow YAML & Standalone JSX)

Every `@marrow/ui` component follows three prop design laws:

1. **Dual-Mode Input (YAML Model Slice OR Standalone Inline JSX)**:
   - Components accept normalized `@marrow/model` objects directly (`device`, `links`, `networks`, `rack`) **or** concise standalone props for MDX articles—with identical field names (`kind`, `mode`, `speed`, `vlans`, `nativeVlan`, `encap`, `protocol`, `poe`, `status`, `face`).
2. **Declare Meaning, Never Pixel Coordinates**:
   - No public component accepts `x`, `y`, `widthPx`, or raw SVG `<path>` strings. Authors declare `preset="switch-24x-rj45-4x-sfp+"`, `u={37}`, `width="10in"`, or `prefix="10.10.0.0/21"`, and `@marrow/design-system` computes all coordinates deterministically.
3. **Controlled & Uncontrolled Progressive Disclosure**:
   - Interactive diagram components expose optional `selectedId` / `defaultSelectedId` / `onSelect` and `focalPort` / `onFocalPortChange` props so they work both as zero-boilerplate static MDX embeds and as synchronized master-detail diagrams.

#### Canonical Prop Contract Signatures

```tsx
// 1. Hardware Faceplate: works from Marrow YAML `Device + Link[]` OR standalone `ports` list
export interface SwitchFaceplateProps {
  /** Archetype preset slug (or custom declarative `portGroups`). */
  preset?:
    | 'switch-8x-rj45-2x-sfp+'
    | 'switch-16x-sfp+'
    | 'switch-16x-poe-2x-sfp+'
    | 'switch-24x-rj45-4x-sfp+'
    | 'switch-48x-rj45-4x-sfp28';
  /** Form-factor width: standard 19-inch EIA-310 or 10-inch mini homelab rack. @default "19in" */
  rackWidth?: '19in' | '10in';
  /** 'blueprint' = true-scale mechanical faceplate; 'compact' = responsive MDX doc card. @default "compact" */
  density?: 'blueprint' | 'compact';
  /** Direct 1:1 binding from normalized Marrow YAML (@marrow/model): */
  device?: Pick<Device, 'id' | 'name' | 'role' | 'status' | 'interfaces'>;
  links?: readonly Link[];
  networks?: readonly NetworkDef[];
  /** Or standalone MDX port declarations: */
  name?: string;
  model?: string;
  ports?: readonly PortStateSpec[];
  focalPort?: string | number;
  onFocalPortChange?: (portId: string) => void;
  className?: string;
}

// 2. Rack Elevation: 19" Enterprise/Homelab & 10" Mini Rack (`Front | Back | Split`)
export interface RackElevationProps {
  rack: {
    id: string;
    name: string;
    units: number;              // e.g. 42, 24, 12 (19in) or 12, 8, 6 (10in)
    width?: '19in' | '10in';    // @default "19in"
    numbering?: 'bottom-up' | 'top-down'; // @default "bottom-up" (EIA-310)
    slots: readonly RackSlotPlacement[];
  };
  links?: readonly Link[];
  networks?: readonly NetworkDef[];
  defaultFace?: 'front' | 'back' | 'split';
  defaultLayer?: 'data' | 'power' | 'all';
  activeVlan?: number | string;
  selectedSlotOrPort?: string;  // e.g. "patch-a" or "patch-a:1"
  onSelect?: (targetId: string | undefined) => void;
  className?: string;
}

// 3. 1px Spine Multi-Hop Trace Rail (L1 Patch Chain or L3 Packet Hop Rail)
export interface PortTraceRailProps {
  chain: readonly {
    device: string;
    port: string;
    kind: 'origin' | 'pass-through' | 'focal' | 'external' | 'terminal';
    media?: string;             // e.g. "10G SFP+ · OS2" or "RJ45 · PoE++"
    vlan?: number | string;
    vlanColor?: string;
    zone?: string;              // e.g. "Room SA" external badge
    unpatchedFront?: boolean;   // Rear-only building wiring indicator
  }[];
  orientation?: 'vertical' | 'horizontal'; // @default "vertical"
  onHopClick?: (device: string, port: string) => void;
  className?: string;
}

// 4. Proportional Subnet Geometry Bar
export interface CidrBlockBarProps {
  prefix: string;               // e.g. "10.10.0.0/21" or "192.168.1.0/24"
  allocations: readonly {
    cidr: string;               // e.g. "10.10.10.0/24"
    name: string;               // e.g. "Infra & PVE"
    vlan?: number;
    color?: string;             // Resolved from 7 OKLCH signal tokens
  }[];
  showUnallocated?: boolean;    // @default true (45° neutral --hatch)
  className?: string;
}
```

---

### 4.4 Automated Vitest `check-taste` Gate

To ensure no contributor or AI agent ever re-introduces generic Tailwind colors, neon glows, ALL-CAPS micro-headers, or `"Key: Value"` clutter, Marrow enforces an automated Vitest suite (`packages/ui/test/check-taste.test.tsx` + `packages/design-system/test/check-taste.test.ts`) running inside `npm test` on every build:

| Gate Rule ID | Invariant Enforced (`DESIGN.md`) | Exact Automated Check (AST / Source + Rendered DOM/SVG) |
| :--- | :--- | :--- |
| **`TASTE-01` Neutral & OKLCH Palette Lock** | Zero Tailwind default color utilities or navy/slate surfaces (`#0b0f15`, `#0f172a`, `#1e293b`). | Scans all `packages/ui/src/**/*.tsx` and `packages/design-system/src/**/*.ts`: fails on `/(?:bg\|text\|border\|ring\|fill\|stroke)-(?:slate\|gray\|navy\|emerald\|amber\|rose\|sky\|blue\|indigo\|purple\|violet\|cyan\|teal\|green\|red\|yellow)-/` and on raw `#rrggbb` literals outside `design-system/src/tokens.ts`. |
| **`TASTE-02` Single Saffron Highlight & WCAG Contrast** | At most **one** Saffron (`#f2af54` / `--degraded` / `--power`) focal highlight per piece (`DESIGN.md` §2); `--ink-faint` contrast `>= 4.5:1` light / `>= 3:1` dark. | Renders each component fixture in dark and light themes; asserts WCAG relative luminance contrast on all text/surface pairs and asserts `count(focalHalo) <= 1` even when multiple ports are connected. |
| **`TASTE-03` Concentric Radius Scale** | Chrome & containers use strictly `20px` (`rounded-[20px]`), `12px` (`rounded-xl`), `8px` (`rounded-lg`), or `9999px` (`rounded-full`). | Rejects `rounded-sm`, `rounded`, `rounded-md`, `rounded-2xl`, `rounded-3xl` on HTML elements; permits small `rx` (`1.5`, `2`, `4`, `6`) strictly inside `<svg>` world-coordinate port cutouts and splitter boots. |
| **`TASTE-04` Typography, Casing & `12px` Min Floor** | `Figtree` sentence case for UI/titles; `JetBrains Mono` (`tabular-nums`) strictly for technical IDs; `>= 12px` chrome text. | Rejects `text-[8px]`..`text-[11px]` on HTML elements (`< 12px` allowed only inside `<svg>` world-space port silkscreens `>= 9px`). Rejects `uppercase` class unless text content matches `/^[A-Z0-9/-]{2,5}$/` (`VLAN`, `LACP`, `BGP`, `OSPF`, `QinQ`). Asserts every `.font-mono` element also carries `tabular-nums` when rendering digits. |
| **`TASTE-05` 3-Data-Point Tier-1 Scan & No Box-in-Box** | Max 3 attributes per scan row; zero `"Key: Value"` label spam; zero nested bordered sub-cards. | Renders every component fixture and asserts: (1) zero text nodes matching `/^(Status\|Author\|Devices\|VLAN\|Speed\|Mode\|IP\|Role):\s/i`; (2) DOM depth of nested `.border` HTML `<div>` containers never exceeds `2` (`Card -> Pill/Control`, never `Card -> SectionBox -> RowBox`). |
| **`TASTE-06` Banned Effects & Motion Restraint** | Zero neon glow, `drop-shadow`, `blur`, `radial-gradient`, `animate-ping`, `animate-bounce`, or hover bounce. | Fails on `animate-ping`, `animate-bounce`, `animate-pulse`, `drop-shadow`, `text-shadow`, `radial-gradient`, `hover:-translate-y`, and any `box-shadow` declaration whose blur radius is `>= 12px` (`shadow-lg`, `shadow-xl`, `shadow-2xl`, `0 0 6px`). |
| **`TASTE-07` Offline HTML ⇄ React 19 Geometry Parity** | Zero drift between compiled offline `.html` SVGs and `@marrow/ui` React 19 components. | Feeds identical `Device`, `Link`, and `Rack` fixtures into `serializeSvgNode(buildGeometry(x))` and React `renderToStaticMarkup(<Component {...x} />)` and asserts identical `<svg>` geometry paths (`d`, `x`, `y`, `width`, `height`, `rx`) and `compareIds` UTF-16 deterministic sort order. |

---

## 5. Phased Foundation Build Order

Each phase lands as an independently testable vertical slice with `npm test`, `npm run compile`, and `npm run registry:build` passing at zero warnings.

### Phase 0 — `@marrow/design-system` Extraction, Registry Bridge & Taste Gate
1. Create `packages/design-system` exporting `TOKEN_ROWS`, `DEFAULT_THEMES`, `themeVars`, `shadcnCssVars`, `SvgNode`, `serializeSvgNode`, and `edgePath` (with `@marrow/visual` re-exporting tokens so `@marrow/site` and `@marrow/runtime` require zero breaking changes).
2. Upgrade `scripts/build-registry.mjs` to bundle `@marrow/design-system` imports into `ui/design-primitives.ts` and attach `cssVars` to every `registry-item.json` (verified by `packages/ui/test/registry.test.ts`).
3. Refactor the existing 6 `@marrow/ui` components (`CableBadge`, `DeviceLink`, `PortStrip`, `DeviceCard`, `VlanBadge`, `MarrowEmbed`) onto `@marrow/design-system` tokens—eliminating `emerald-500`/`purple-500`/`slate-400`, `animate-ping`, `text-[9px]`, and `uppercase` drift.
4. Land the `TASTE-01`..`TASTE-07` Vitest `check-taste` gate in `packages/ui/test/check-taste.test.tsx`.

### Phase 1 — Dimension A & B: L1 Hardware Atoms, Faceplates & Wiring/Pinout Visuals
1. Implement pure geometry builders and React components for `<PortJack />` (4-state fill hierarchy + RJ45/SFP+/QSFP28/LC/SC/MPO silhouettes + PoE/TIA-598-C markers), `<TransceiverPlug />`, `<UtilityConnector />`, `<DriveBay />`, and `<PcieBracket />`.
2. Build `<PortGroup />`, `<SwitchFaceplate />` (`blueprint` + `compact` modes across 19" and 10" presets), `<PatchPanel />`, and `<FiberPatchTray />`.
3. Build `<PatchCable />`, `<BreakoutHarness />` (`1 → 4×` / `1 → 6×`), `<LagBundle />`, `<PowerWhipPair />`, `<WirelessLinkArc />`, `<PinoutStrip />` (`T568B` / `T568A` / `Rollover`), and `<FiberPolarityMap />` (`LC A-to-B` & `MPO-12 Type A/B/C`).

### Phase 2 — Dimension C & E (Physical): Rack Elevations (19" & 10") & `PortTraceRail`
1. Implement `<RouterAppliance />`, `<ServerFaceplate />`, and `<UpsPduFaceplate />` (`Front | Back` dual-face geometry).
2. Implement `<RackSlot />` (EIA-310 cage-nut ear selection, `blank-1u` / `brush-1u` hatched fillers, and `half-rack` `1U` dual mini-PC shelf) and `<RacewayBus />` (zero-faceplate-crossing horizontal collectors + 1D interval-colored left/right vertical raceway lanes + cross-face/bulkhead pills).
3. Assemble `<RackElevation />` supporting `42U`/`12U` `19-inch` cabinets and `12U`/`8U`/`6U` `10-inch` homelab mini-racks with `Front | Back | Split` and `Data | Power` toggles, paired with `<PortTraceRail />` (`1px` multi-hop L1 spine) in both `@marrow/ui` and Marrow's `.m-inspector` `Ports` tab.

### Phase 3 — Dimension D & E (Logical): L2/L3 Overlays, Subnet Geometry & `shadcn` Catalog
1. Implement `<MicroTopology />`, `<ZoneContainer />`, `<HaPairGroup />` (floating VIP + `pfsync`/`MLAG`), `<VlanTrunkBar />` (`802.1Q` + `QinQ` + `STP`), `<EncapsulationStack />` (MTU header math), and `<TunnelOverlay />` (two-plane underlay vs. overlay).
2. Implement `<PacketHopRail />` (L3/NAT/Firewall `ALLOW`/`DROP` `1px` spine), `<CidrBlockBar />` (proportional VLSM subnet geometry), `<PeeringCard />` (`BGP`/`OSPF`), and `<IngressFlow />` (`DNS → TLS Proxy → Backend Services`).
3. Publish the complete `registry.json` catalog (`/r/<component>.json`) and interactive component reference pages on `docs/content/docs/components/` so any MDX site (including `loopback0`) or React engineering portal can install single primitives with `npx shadcn@latest add` and zero visual drift.
