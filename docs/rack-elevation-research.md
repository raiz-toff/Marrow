# Declarative Rack Elevation and Port-Wiring Architecture Specification

- **Status**: Proposed (`ADR-0019` Research & Compiler Blueprint)
- **Target**: Marrow v2 Compiler Monorepo (`@marrow/diagnostics` → `@marrow/model` → `@marrow/schema` → `@marrow/scene` → `@marrow/layout` → `@marrow/lint` → `@marrow/visual` → `@marrow/render-svg` → `@marrow/site` → `@marrow/runtime` → `@marrow/ui`)
- **Design System**: `DESIGN.md` (`raiz-toff/PersonalDesignSystem` Spacious Shell, 7-family OKLCH signal palette, 3-data-point Tier-1 scan rule)

---

## Context and domain benchmark

Marrow compiles declarative network topology YAML into self-contained, offline, interactive HTML diagrams with zero manual drag-and-drop editing and zero NSoT/IPAM database dependencies. Today, `@marrow/layout` computes logical and physical node-link graphs (`zoned`, `tiered`, `ring`, `hub-spoke`, `mesh`, `flat`). Network engineers and homelab operators also document physical 19-inch (and 10-inch mini) rack cabinets, front/rear mounting faces, keystone patch panels, SFP+/LC transceivers, and end-to-end horizontal cable runs.

Benchmarking the reference Patchdocs (PATCHBOX) rack view alongside NetBox, UniFi Port Manager, Device42, and `rackdiag` establishes what Marrow adopts and what Marrow eliminates:

| Benchmark tool | Strength adopted into Marrow | Failure mode eliminated by Marrow (`DESIGN.md`) |
| :--- | :--- | :--- |
| **Patchdocs / PATCHBOX** | Bus-bundled orthogonal raceway collector trunks; 4-state port silhouette density; `Front \| Back` plane switcher; multi-hop `Wired ports` trace across passive managers and room floorboxes. | Drag-and-drop `+` empty-slot buttons; nested `1px` card borders around every port; repetitive `HQ/28/SL/RK001_M/` path prefixes on every hop line. |
| **NetBox (Elevations & Cable Trace)** | Data model pairing active `Interfaces` with passive `FrontPort ↔ RearPort` (`1:1` keystone or `1:N` MPO breakout) for deterministic multi-hop physical traces. | Static text rectangles with zero port-level interactive cables on the rack SVG itself. |
| **UniFi Port Manager** | Instant visual parity with physical port blocks (`3×8` patch panels, `2×12` odd/even switches + right SFP+ cages); per-jack VLAN/PoE/speed inspection. | Vendor-locked photorealistic bitmaps that fail theme switching and clean vector blueprint export. |
| **Device42 & netTerrain** | Plane separation (`Data` vs `Power` whips) and cross-face / out-of-rack bulkhead indicators. | Unfiltered all-at-once multi-color cable rendering that draws spaghetti across faceplates. |
| **`rackdiag` (`nwdiag`)** | Git-diffable `U: Device` declarative text authoring with zero manual pixel math. | Static boxes without front/back depth, port archetypes, patch-cord routing, or an inspector. |

### Non-negotiable compiler invariants preserved

1. **Determinism**: Identical YAML produces byte-identical HTML/SVG output across OS locales using UTF-16 code-unit sorting (`compareIds`, `byId`) and static glyph tables (`@marrow/metrics`).
2. **Self-containment**: Zero external network requests, fonts, or image assets at runtime. All port silhouettes (`rj45`, `sfp+`, `qsfp28`, `lc-duplex`, `iec-c13`, `drive-bay`) compile as pure vector primitives.
3. **Declared meaning**: Rack units, faces, faceplate presets, and port mappings are explicitly declared in YAML—never guessed from device names.
4. **Machine-readable diagnostics**: Every rack collision, out-of-bounds U-slot, or invalid port reference emits a stable `MRW-E0xx` / `MRW-W1xx` diagnostic with YAML line/column snippets and fix hints.
5. **Overlap-free geometry**: `@marrow/lint` enforces L1 build-failing checks guaranteeing zero U-slot overlaps, zero cables crossing device faceplates, and zero collinear overlapping raceway tracks.

---

## 1. Single-YAML authoring specification (zero coordinate boilerplate)

An existing Marrow v2 YAML file becomes rack-capable by adding a top-level `racks:` list and an optional `rack:` placement block on rack-mounted `devices:`. Non-racked devices (`isp-fiber`, `offsite-vps`, `wifi7-ap`, `poe-cameras`, wall floorboxes) omit `rack:` and remain external peers. A single `links:` list drives both the **Topology** graph and the **Rack** port-wiring elevation.

### 1.1 Top-level `racks:` and `default_view:` schema

```yaml
marrow: 2
name: Marrow HQ & 10G Core Closet
default_view: topology # 'topology' (default) | 'rack'

racks:
  - id: rk01
    name: MDF Cabinet RK01
    units: 42                # integer 1..60 (default: 42; homelab: 12, 15, 18, 24)
    numbering: bottom-up     # 'bottom-up' (EIA-310 default: U1 at bottom) | 'top-down'
    width_mm: 482.6          # 482.6 (19-inch standard, default) | 254 (10-inch homelab mini-rack)
    depth: 4-post            # '4-post' (default, supports front/back/both) | '2-post'
    zone: backbone           # optional reference to zones[].id
    note: Main 42U MDF cabinet with left/right vertical finger ducts
```

### 1.2 Device `rack:` placement and sub-U half-rack shelves

Each rack-mounted entry in `devices:` declares a `rack:` mapping:

```yaml
devices:
  - id: patch-a
    name: Patch Panel A
    icon: generic/hardware/patch-panel
    zone: backbone
    rack:
      id: rk01
      u: 36                          # lowest U occupied (1..units)
      height: 1                      # integer U span 1..16 (default: 1)
      face: front                    # 'front' (default) | 'back' | 'both'
      slot: full                     # 'full' (default) | 'left' | 'right' (half-width 1U shelf)
      faceplate: 24x-rj45-patch      # built-in preset slug (or custom port_groups: below)
      passthrough: "1:1"             # 'none' | '1:1' | 'mpo12-lc' (auto '1:1' for *-patch / cable-mgr-*)
      show_in_topology: false        # default false for passive L1 panels/blanks; true for active L2/L3/compute
```

- **Depth and `face` semantics**:
  - `face: front` (half-depth patch panels, short-depth switches): occupies the front plane at `[u, u + height - 1]`. Renders full interactive jacks on `Front` and a `22%`-opacity rear silhouette (or rear punchdown block on `passthrough: "1:1"` panels) on `Back`, allowing another half-depth `face: back` device (such as a rear TOR switch or 1U rear PDU) to mount at the **same U** on the rear rails without collision.
  - `face: back` (rear-mounted TOR switches like `SW02` at `U31` in the Patchdocs reference, or rear 1U PDUs): renders a `22%`-opacity ghosted port silhouette on `Front` and full interactive jacks on `Back`.
  - `face: both` (full-depth `2U`/`4U` servers, ZFS NAS chassis, Smart-UPS): reserves both front and rear rails across `[u, u + height - 1]`, rendering a front bezel/drive-bay elevation on `Front` and rear NIC/IPMI/IEC power receptacles on `Back`.
- **Sub-U half-rack shelf (`slot: left | right`)**:
  - Homelab HA pairs such as Protectli firewalls (`fw-01` + `fw-02`) and Minisforum MS-01 nodes (`pve-01` + `pve-02` in `docs/demos/homelab.yaml`) mount side-by-side on one `1U` shelf. Setting `slot: left` on `fw-01` (`u: 10`) and `slot: right` on `fw-02` (`u: 10`) splits the `480px` 19-inch aperture into two `236px` half-bays separated by an `8px` center divider.

### 1.3 Built-in faceplate preset catalog and declarative `port_groups:` escape hatch

Authors select a concise `faceplate:` preset slug—or declare `port_groups:` for custom hardware—with zero pixel coordinates:

| Preset slug | Default `height` / `face` | Physical jack geometry and canonical port IDs | Target hardware archetype |
| :--- | :--- | :--- | :--- |
| `24x-rj45-patch` | `1U` · `front` (rear punchdown) | Single row, `3×8` RJ45 keystones (`1..24`; aliases `front/1..24`, `rear/1..24`). | 24-port Cat6/Cat6A keystone patch panels (`A..F`). |
| `48x-rj45-patch` | `1U` · `front` (rear punchdown) | Dual row, `2×(3×8)` RJ45 keystones (`1..24` top, `25..48` bottom). | High-density 48-port copper patch panels. |
| `12x-rj45-patch` | `1U` · `front` (rear punchdown) | Single row, `2×6` RJ45 keystones (`1..12`). | 10-inch homelab mini-rack patch panels. |
| `lc-duplex-24` | `1U` · `front` (rear fiber) | Single row, `3×8` square LC duplex adapters (`1..24`; `front/1..24`, `rear/1..24`). | Fiber optic patch enclosures (`FPP01`). |
| `cable-mgr-24` | `1U` · `front` | 24 narrow vertical cassette pass-through slots (`1..24`; `front/1..24`, `rear/1..24`). | PATCHBOX 24-cassette frames (`PBX01..03`). |
| `brush-1u` / `blank-1u` | `1U` · `front` | `15%` `45°` neutral hatched brush strip or solid zinc filler plate (0 ports). | Airflow blanking plates and brush pass-throughs. |
| `24x-rj45+4x-sfp+` | `1U` · `front` | Left `38%` bezel; center `2×12` odd-over-even RJ45 (`1..24`); right `2×2` SFP+ (`sfp1..4` / `25..28`). | Enterprise 1G/2.5G access switches (`SW01..03`). |
| `48x-rj45+4x-sfp28` | `1U` · `front` | `4×(2×6)` odd-over-even RJ45 (`1..48`) + right `2×2` SFP28 (`sfp1..4` / `49..52`). | High-density campus / TOR switches. |
| `16x-poe+2x-sfp+` | `1U` · `front` | Left `28×28px` LCM display + `1×16` RJ45 (`port1..16` / `1..16`) + right `1×2` SFP+ (`sfp1..2`). | UniFi Pro Max 16 PoE++ (`poe-sw`). |
| `16x-sfp+` | `1U` · `front` | `2×8` odd-over-even SFP+ cages (`sfp1..16`) + right `mgmt` (`eth0`) + `console` RJ45. | MikroTik CRS317-1G-16S+RM (`core-10g`). |
| `gateway-8x-rj45+4x-sfp+` | `1U` · `front` | Left `58%` bezel + right `2×4` odd-over-even RJ45 (`1..8` / `eth0..7`) + `2×2` SFP+ (`sfp1..4`). | Edge routers and rack firewalls (`RT01`). |
| `appliance-4x-rj45+2x-sfp+` | `1U` · `front` (`half` ok) | `1×4` 2.5GbE RJ45 (`igc0..3` / `1..4`) + `1×2` 10G SFP+ (`ix0..1` / `sfp1..2`). | Protectli VP4630 / OPNsense (`fw-01`, `fw-02`). |
| `minipc-2x-sfp+2x-rj45` | `1U` · `front` (`half` ok) | `1×2` 10G SFP+ (`sfp0..1`) + `1×2` 2.5GbE RJ45 (`eth0..1`). | Minisforum MS-01 hypervisors (`pve-01`, `pve-02`). |
| `server-2u-8bay` | `2U` · `both` | `Front`: `2×4` 3.5" drive bays + power LED. `Back`: `2×` IEC C14 (`psu0..1`), `ipmi`, `2×` RJ45 (`eth0..1`), `2×` SFP+ (`sfp0..1`). | TrueNAS 8-bay storage servers (`truenas`). |
| `server-4u-gpu` | `4U` · `both` | `Front`: airflow grill + status bar. `Back`: `2×` IEC C14 (`psu0..1`), `ipmi`, `2×` SFP+ (`sfp0..1`), `2×` RJ45 (`eth0..1`). | 4U GPU / hypervisor nodes (`ai-gpu`). |
| `ups-2u` | `2U` · `both` | `Front`: status LCD + load bar. `Back`: `8×` IEC C13 outlets (`out1..8`) + `mgmt` / `nut` RJ45. | APC Smart-UPS 1500 (`rack-ups`). |
| `pdu-1u-rear` | `1U` · `back` | `12×` chamfered IEC C13 outlets (`out1..12`) + `1×` IEC C20 inlet (`in1`) + `mgmt` RJ45. | Switched 1U rear rack PDUs. |

#### Custom declarative `port_groups:` (zero pixel math)

When hardware differs from built-in presets, authors compose `port_groups:` left-to-right; `@marrow/layout` computes exact spacing automatically:

```yaml
rack:
  id: rk01
  u: 39
  height: 1
  face: front
  port_groups:
    - id: lan
      jack: rj45          # 'rj45' | 'sfp+' | 'qsfp28' | 'lc-duplex' | 'iec-c13' | 'iec-c14' | 'drive-bay'
      count: 8
      rows: 2             # 1 | 2
      numbering: odd-even # 'odd-even' (1,3,5,7 / 2,4,6,8) | 'row-major' (1..4 / 5..8)
      start: 1
      prefix: ""          # produces port IDs "1".."8"
      align: right        # 'left' | 'right'
    - id: uplinks
      jack: sfp+
      count: 4
      rows: 2
      numbering: odd-even
      start: 1
      prefix: sfp         # produces port IDs "sfp1".."sfp4"
      align: right
```

#### Explicit OS-interface-to-jack binding (`interfaces[].jack`)

To uphold Invariant #3 (*Declared Meaning—never guess from names*), custom Linux/BSD interface names (`enp2s0f0`, `vmbr30`, `igc0`) bind explicitly to a physical faceplate jack ID via an optional `jack:` field on `devices[].interfaces[]`:

```yaml
interfaces:
  - { name: enp2s0f0, jack: sfp0, description: 10G Core Trunk }
  - { name: enp2s0f1, jack: sfp1, description: 10G Corosync }
```

Virtual interfaces (`wg0`, `lo0`, `vlan10`) omit `jack:` and render in the **Topology** view and **Interfaces** table without claiming a physical rack port.

### 1.4 Single `links:` source of truth, range expansion, and passive L1 projection

Authors write every connection once under `links:`. Three compiler mechanisms project that single list cleanly into both views:

1. **Face-qualified passive port endpoints (`front/N` and `rear/N`)**:
   - On any device with `passthrough: "1:1"`, port `N` exposes two distinct physical terminals: `patch-a:front/1` (alias `patch-a:1` on front patch cords) and `patch-a:rear/1` (horizontal structured cabling punchdown to wall outlets or rear switches).
   - `@marrow/schema` treats `patch-a:front/1` and `patch-a:rear/1` as separate physical terminals for `MRW-W101` duplicate-port validation while synthesizing an internal `passthrough` graph edge `patch-a:front/1 ↔ patch-a:rear/1`.
2. **Deterministic port-range shorthand (`expandLinkRanges`)**:
   - Structured cabling commonly patches 12 or 24 contiguous ports identically (`sw02:1-12` → `pbx02:rear/1-12`, `pbx02:front/1-12` → `patch-a:front/1-12`).
   - Supporting `{prefix}{start}-{end}` on `from` and `to` unrolls deterministically during `rawToTopology()` into `N` individual `Link` objects preserving line/column source locations:
     ```yaml
     - from: sw02:1-12
       to: pbx02:rear/1-12
       kind: copper
       speed: 1G
       mode: access
       vlans: 10
     - from: pbx02:front/1-12
       to: patch-a:front/1-12
       kind: copper
       speed: 1G
     ```
3. **Dual-view projection (`projectLogicalTopology` vs `projectRackElevation`)**:
   - **Logical Topology Projection**: Devices with `rack.show_in_topology: false` (default for passive `*-patch`, `cable-mgr-*`, `brush-*`, `blank-*`) are contracted out of the node-link topology graph. Any multi-hop physical path `sw02:1 → pbx02:rear/1 == pbx02:front/1 → patch-a:front/1 == patch-a:rear/1 → wifi7-ap:eth0` contracts into one clean logical edge `sw02:1 ── wifi7-ap:eth0` carrying `via: [{ device: 'pbx02', port: '1' }, { device: 'patch-a', port: '1' }]`. Unpatched rear drops (`patch-a:rear/3 → fb04:1` with nothing on `patch-a:front/3`) do not clutter the active L2/L3 topology.
   - **Rack Elevation Projection**: Renders every device mounted in `rackId`, draws front patch cords on `Front`, rear cords and power whips on `Back`, marks rear-punched unpatched front jacks in **State 1 (`rear-only`)**, and terminates cross-face (`⇢ Back · sw02:01`) or out-of-rack (`⇡ Wireless & IoT · wifi7-ap:eth0`) runs cleanly at bulkhead micro-pills.

### 1.5 Worked YAML example (homelab + structured patch panel)

```yaml
marrow: 2
name: 10G Homelab & Patch Elevation
profile: homelab
theme: dark

networks:
  - { id: mgmt, vlan: 10, name: Infra & PVE, cidr: 10.10.10.0/24, color: "#58a9e9" }
  - { id: storage, vlan: 20, name: ZFS Storage, cidr: 10.10.20.0/24, color: "#19A9B8" }
  - { id: iot, vlan: 40, name: Smart Home, cidr: 10.10.40.0/24, color: "#f2af54" }

zones:
  - { id: backbone, name: Core & Rack, accent: "#19A9B8" }
  - { id: iot, name: Office & Wireless, accent: "#f2af54" }

racks:
  - id: lab-12u
    name: 12U Enclosed Homelab Rack
    units: 12
    numbering: bottom-up
    zone: backbone

devices:
  - id: patch-a
    name: Keystone Patch Panel A
    icon: cisco/switches/workgroup-switch
    zone: backbone
    rack: { id: lab-12u, u: 12, faceplate: 24x-rj45-patch }

  - id: core-10g
    name: MikroTik CRS317 10G Core
    icon: cisco/switches/layer-3-switch
    tier: core
    zone: backbone
    hero: true
    mgmt_ip: 10.10.10.1
    rack: { id: lab-12u, u: 11, faceplate: 16x-sfp+ }

  - id: poe-sw
    name: UniFi Pro Max 16 PoE++
    icon: homelab/glyphs/switch
    tier: access
    zone: backbone
    mgmt_ip: 10.10.10.15
    rack: { id: lab-12u, u: 10, faceplate: 16x-poe+2x-sfp+ }

  - id: pve-01
    name: Proxmox Node 01
    icon: homelab/brands/proxmox
    tier: distribution
    zone: backbone
    ha_pair_with: pve-02
    interfaces:
      - { name: enp2s0f0, jack: sfp0 }
      - { name: enp2s0f1, jack: sfp1 }
    rack: { id: lab-12u, u: 8, slot: left, faceplate: minipc-2x-sfp+2x-rj45 }

  - id: pve-02
    name: Proxmox Node 02
    icon: homelab/brands/proxmox
    tier: distribution
    zone: backbone
    ha_pair_with: pve-01
    interfaces:
      - { name: enp2s0f0, jack: sfp0 }
      - { name: enp2s0f1, jack: sfp1 }
    rack: { id: lab-12u, u: 8, slot: right, faceplate: minipc-2x-sfp+2x-rj45 }

  - id: truenas
    name: TrueNAS SCALE 96TB
    icon: homelab/brands/truenas
    tier: distribution
    zone: backbone
    rack: { id: lab-12u, u: 4, height: 2, face: both, faceplate: server-2u-8bay }

  - id: rack-ups
    name: APC Smart-UPS 1500
    icon: homelab/glyphs/ups
    tier: endpoint
    zone: backbone
    status: degraded
    rack: { id: lab-12u, u: 1, height: 2, face: both, faceplate: ups-2u }

  - id: wifi7-ap
    name: Ceiling Wi-Fi 7 AP
    icon: homelab/brands/unifi
    tier: endpoint
    zone: iot

links:
  - { from: core-10g:sfp12, to: poe-sw:sfp1, kind: fiber, speed: 10G, mode: trunk, vlans: "10,40" }
  - { from: core-10g:sfp3, to: pve-01:enp2s0f0, kind: dac, speed: 10G, mode: trunk, vlans: "10,20" }
  - { from: core-10g:sfp4, to: pve-02:enp2s0f0, kind: dac, speed: 10G, mode: trunk, vlans: "10,20" }
  - { from: core-10g:sfp5, to: truenas:sfp0, kind: dac, speed: 10G, lag: bond0, lacp: active, mode: trunk, vlans: "20" }
  - { from: core-10g:sfp6, to: truenas:sfp1, kind: dac, speed: 10G, lag: bond0, lacp: active, mode: trunk, vlans: "20" }
  - { from: poe-sw:port1, to: patch-a:front/1, kind: copper, speed: 2.5G, mode: trunk, vlans: "10,40", poe: bt }
  - { from: patch-a:rear/1, to: wifi7-ap:eth0, kind: copper, speed: 2.5G, mode: trunk, vlans: "10,40", poe: bt }
  - { from: truenas:psu0, to: rack-ups:out1, kind: power, status: degraded }
```

### 1.6 Validation and diagnostic codes (`@marrow/diagnostics` and `@marrow/schema`)

Codes are permanent additions to `packages/diagnostics/src/codes.ts`:

| Code | Severity | Condition checked in `semanticChecks()` | Fix hint emitted |
| :--- | :--- | :--- | :--- |
| `MRW-E020` | `error` | `devices[i].rack.id` does not match any `racks[].id` (or `racks[i].zone` unknown). | Suggest closest `racks[].id` via `closestMatches()`. |
| `MRW-E021` | `error` | `u < 1`, `height < 1`, or `u + height - 1 > rack.units`. | `"Device spans U36..U43, exceeding rack 'rk01' capacity (42U)"`. |
| `MRW-E022` | `error` | Two devices in the same rack have intersecting U ranges `[u1, u1+h1-1] ∩ [u2, u2+h2-1] ≠ ∅`, conflicting faces (`face1 === 'both' \|\| face2 === 'both' \|\| face1 === face2`), and conflicting horizontal slots (`slot1 === 'full' \|\| slot2 === 'full' \|\| slot1 === slot2`). | Point to first occupying device's `rack.u` and suggest free U slots or `face: back` / `slot: right`. |
| `MRW-E023` | `error` | A link endpoint on a rack-mounted device with a declared `faceplate` / `port_groups` names a physical port outside the faceplate's port map (e.g. `patch-a:29` on `24x-rj45-patch`), and it is not a non-jack virtual interface (`mode: tunnel` / `kind: wireless` / `interfaces[]` without `jack`). | List valid port ID ranges for the preset (`1..24`, `front/1..24`, `rear/1..24`) or advise adding `interfaces[].jack`. |
| `MRW-E024` | `error` | Range endpoint `from: a:1-12` paired with `to: b:1-8` has unequal span counts (`12 ≠ 8`) or descending bounds (`12-1`). | `"Port ranges must have equal length (got 12 ports in 'from' and 8 ports in 'to')"`. |
| `MRW-W109` | `warning` | Link `kind` contradicts physical jack media (`kind: fiber` on `rj45`, `kind: copper` on `lc-duplex`, `kind: power` on non-`iec-*` jack). | Suggest matching link `kind` (`copper`, `fiber`, `dac`, `power`) or target port group. |
| `MRW-W110` | `warning` | Active link connects an unmapped OS interface name (e.g. `pve-01:enp2s0f0`) on a racked device without `interfaces[].jack`, causing the link to be omitted from port-level rack wiring. | `"Bind 'enp2s0f0' to a faceplate jack in interfaces: [{ name: enp2s0f0, jack: sfp0 }]"`. |
| `MRW-W111` | `warning` | A declared `racks[i]` entry contains zero mounted devices. | `"Assign devices with 'rack: { id: ... }' or remove the unused rack"`. |

---

## 2. Multi-view integration inside compiled Marrow diagrams

When `topology.racks.length > 0`, a compiled Marrow page embeds **both** the Topology stage and the Rack Elevation stage(s) inside the existing Personal Design System Spacious Shell (`DESIGN.md` §5), sharing one sidebar, one command bar, one `PointerEvent` camera, one `Ctrl+K` spotlight, and one right-hand detail inspector.

```mermaid
flowchart LR
  YAML["input/net.yaml\n(racks + devices + links)"] --> Schema["@marrow/schema\nvalidate + expand ranges"]
  Schema --> Model["@marrow/model\nTopology (racks, devices, links)"]
  Model --> TopoProj["projectLogicalTopology()\ncollapse passive L1 panels"]
  Model --> RackProj["projectRackElevation()\nfront + back per rack"]
  TopoProj --> ElkLayout["@marrow/layout\nELK + libavoid + tidy"]
  RackProj --> RackLayout["@marrow/layout\nEIA-310 + bus-duct router"]
  ElkLayout --> Lint["@marrow/lint\nlintScene + lintRackScene"]
  RackLayout --> Lint
  Lint --> Visual["@marrow/visual + @marrow/render-svg\nHero SVG / Scale Canvas"]
  Visual --> Site["@marrow/site + @marrow/runtime\nTopology | Rack switcher + Ports inspector"]
```

### 2.1 Spacious Shell chrome placement (`DESIGN.md` §5 compliance)

1. **Command Bar View Switcher (`>= 768px`, `.m-command-bar`)**:
   - When `racks.length > 0`, `.m-header-right` renders a compact `8px`-radius segmented pill (`Topology | Rack`, `Figtree` `13px` weight 500, `32px` height, `background: var(--bg-raise)`, `border: 1px solid var(--line)`) immediately left of `Search devices… Ctrl K`.
   - Staying strictly within `DESIGN.md`'s navigation restraint rule, multiple racks do **not** spawn `N` top-bar tabs; clicking `Rack` activates Rack mode and reveals a compact rack selector pill in the stage HUD when `racks.length > 1`.
2. **Contextual Rack Stage HUD (`Front | Back`, `Rack Selector`, `Data | Power`)**:
   - Positioned top-left inside `.m-stage-wrap` (`top: 12px; left: 12px; z-index: 20`), visible only when `[data-stage-view="rack"]` is active on `<html>` (matching the top-left `Front | Back` placement in the Patchdocs reference):
     - **`Front | Back` segmented pill** (`data-m="rack.face"`, `data-face="front|back"`): switches elevation planes in `150ms` while preserving camera zoom `k` and vertical U scroll offset `y`.
     - **Rack picker** (`data-m="rack.select"`, rendered only when `racks.length > 1`): switches between `All racks` (side-by-side elevation row) and individual cabinets (`RK01`, `RK02`).
     - **`Data | Power` filter pill** (`data-m="rack.layer"`, rendered only when `kind: power` links exist in the rack): defaults to `Data` on `Front` and `All` (`Data + Power`) on `Back` so UPS/PDU power whips never clutter front Cat6/SFP+ trunks.
3. **Tablet (`768px – 1024px`) and Phone (`< 768px`) Ergonomics**:
   - On `< 768px`, `.m-mobile-strip` displays a compact `Topo | Rack` pill beside `.m-strip-theme`, while the floating `Front | Back` pill sits cleanly below `--strip-height` (`top: calc(36px + env(safe-area-inset-top, 0px) + 8px)`).
   - Because individual RJ45 keystones measure `11×11px` in world coordinates, tapping a `1U` faceplate at `fit` zoom (`k < 1.35`) on a coarse pointer (`pointer: coarse`) selects the **device** (`half` bottom sheet) and performs a focal zoom (`k ≥ 1.8`) onto that U-slot; once zoomed in (`k ≥ 1.35`), tapping an individual jack selects that **specific port** and highlights its 1-to-1 cord.

### 2.2 Page contract and multi-stage DOM architecture (`page-contract.ts`)

To preserve every invariant in `chrome.test.ts`, `tokens.test.ts`, `boot*.test.ts`, and `hooks-guard.test.ts`:

- **New `HOOKS` entries in `packages/runtime/src/shared/page-contract.ts`** (all `on: NONE` conditional hooks so non-rack pages remain 100% unchanged):
  - `'view.switch': { tag: 'element', count: 'many', on: NONE }` (`data-view="topology|rack"`)
  - `'rack.hud': { tag: 'element', count: 'one', on: NONE }`
  - `'rack.face': { tag: 'element', count: 'many', on: NONE }` (`data-value="front|back"`)
  - `'rack.layer': { tag: 'element', count: 'many', on: NONE }` (`data-value="all|data|power"`)
  - `'rack.select': { tag: 'select', count: 'one', on: NONE }`
- **New `STAGE_HOOKS` and `STAGE_ATTR` in `@marrow/visual/src/hooks.ts`** (keeping `runtime/src/client/*.ts` free of raw `.m-*` / `[data-*]` literals for `hooks-guard.test.ts`):
  - `STAGE_HOOKS.rackSvg = '.m-rack-svg'`, `STAGE_HOOKS.rackSlot = '.m-rack-slot[data-node]'`, `STAGE_HOOKS.rackPort = '.m-rack-port[data-port]'`, `STAGE_HOOKS.rackCord = '.m-rack-cord[data-edge]'`, `STAGE_HOOKS.rackTrunk = '.m-rack-trunk[data-trunk]'`, `STAGE_HOOKS.rackTerm = '.m-rack-term[data-term]'`.
  - `STAGE_ATTR.rack = 'data-rack'`, `STAGE_ATTR.face = 'data-face'`, `STAGE_ATTR.port = 'data-port'`, `STAGE_ATTR.trunk = 'data-trunk'`, `STAGE_ATTR.u = 'data-u'`.
- **Zero-Rebuild Stage Swap**:
  - Hero tier (`<= 250` nodes / `<= 8` racks): `@marrow/site` pre-renders `<svg class="m-svg" data-stage="topology">` alongside `<svg class="m-svg m-rack-svg" data-stage="rack" data-rack="rk01" data-face="front" hidden>` and `data-face="back" hidden` sharing a single deduplicated `<svg class="m-sprite">` icon symbol table. Switching `Topology ↔ Rack` or `Front ↔ Back` toggles `hidden`, rebinds `Camera`'s `<g class="m-camera">` target, and updates `camera.setSceneSize(w, h)` instantaneously offline.
  - Scale tier (`> 8` racks in a data-center hall): `CanvasEngine` swaps `RackScene` JSON buffers at 60 fps using the same `@marrow/visual` paint resolver.

### 2.3 Deep-link URL hash, cross-view continuity, and blueprint export

- **Deep-Link URL Hash (`packages/runtime/src/shared/hash.ts`)**:
  - Extend `ViewState` and `VIEW_KEYS` (`['v', 'r', 'f', 'd', 'p', 'c']`):
    `#v=rack;r=rk01;f=front;d=patch-a;p=1;c=310,420,1.65`
    (`v` = `topology | rack`, `r` = `rackId | all`, `f` = `front | back`, `d` = selected `deviceId`, `p` = selected `portId`, `c` = camera `x,y,k`).
  - Default views omit redundant pairs (`v=topology` omitted when `default_view: topology`), preserving existing `#d=core-10g;c=...` URLs verbatim.
- **Cross-View Selection Continuity**:
  - Selecting `core-10g` on the Topology stage and clicking `Rack` keeps `selected = 'core-10g'`, switches to `core-10g.rack.id` (`Front` or `Back` matching `core-10g.rack.face`), highlights `core-10g`'s mounting ears + patch trunks, and animates `camera.flyTo(uSlotBox)`.
  - Clicking an out-of-rack termination pill (`⇡ wifi7-ap:eth0`) in Rack view switches to `Topology` view and runs `selectDevice(ctx, 'wifi7-ap', true)`.
- **Standalone Mode, CLI Snapshot, and Blueprint Export**:
  - Setting `default_view: rack` boots the page directly into Rack Elevation mode (ideal for embedding `#embed=true;v=rack;r=rk01;f=front` inside documentation or `loopback0` lab guides).
  - `marrow snapshot input/net.yaml --view rack --rack rk01 --face front -o rack-front.png` captures headless Playwright PNG/SVG snapshots.
  - The existing **Export** dialog (`export.dialog`) exports whichever view (`Topology` or active `Rack` face) is currently on stage as theme-accurate **SVG** or **2×/3× Retina PNG**, honoring **Redact private IPs/domains**, **Title Block**, and **Networks (VLAN) Legend**.

---

## 3. Deterministic orthogonal duct-routing engine (`@marrow/layout` + `@marrow/render-svg`)

### 3.1 Canonical EIA-310 coordinate geometry

Real 19-inch EIA-310-D equipment measures `482.6 mm` ear-to-ear (`450.85 mm` inner rail opening) by `44.45 mm` per `1U` (`10.86 : 1` width-to-height ratio). Marrow maps `1 mm ≈ 1 px` for the faceplate body and inserts an explicit `10px` horizontal inter-U cable channel beneath every `1U` slot so patch cords **never** cross a faceplate:

| Constant | 19-inch (`482.6 mm`) | 10-inch (`254 mm`) | Geometric role |
| :--- | :--- | :--- | :--- |
| `U_FACE_H` | `44 px` | `44 px` | `1U` physical chassis faceplate height (`N`-U chassis height = `N * 54 - 10`). |
| `U_CHANNEL_H` | `10 px` | `10 px` | Dedicated inter-U horizontal cable collector channel below each `U`. |
| `U_PITCH` | `54 px` | `54 px` | Total vertical pitch per rack unit (`U_FACE_H + U_CHANNEL_H`). |
| `FACEPLATE_W` | `480 px` | `252 px` | Inner chassis faceplate width between left and right mounting ears. |
| `EAR_W` | `24 px` | `20 px` | Mounting flange width on each side (`3` EIA cage-nut holes per `1U`). |
| `DUCT_W` | `max(48, 16 + T·5)` | `max(40, 14 + T·5)` | Left and right vertical raceway duct width (`T` = max concurrent vertical tracks). |
| `CABINET_PAD_Y` | `28 px` | `24 px` | Top/bottom cabinet header and plinth clearance inside outer frame. |
| `CABINET_WALL` | `8 px` | `8 px` | Double-line architectural cabinet shell border. |
| `RULER_OFFSET` | `20 px` | `18 px` | External gap left of cabinet wall so left raceway cables never cross U numbers. |
| `RULER_W` | `32 px` | `32 px` | Tabular U-ruler column (`Figtree` `12px`, right-aligned ticks at U boundaries). |

#### Exact coordinate equations (origin `(0, 0)` at rack top-left)

Let `x_cab = RULER_W + RULER_OFFSET`. Then across the horizontal X-axis:
- **External U-Ruler axis**: `x_ruler = RULER_W` (tick marks `[x_ruler - 4, x_ruler]`, labels at `x_ruler - 8`).
- **Left Vertical Raceway Duct**: `x ∈ [x_cab + CABINET_WALL, x_leftEar]`, where `x_leftEar = x_cab + CABINET_WALL + DUCT_W_LEFT`.
- **Left Mounting Ear**: `x ∈ [x_leftEar, x_leftEar + EAR_W]`.
- **Inner Chassis Faceplate**: `x_face = x_leftEar + EAR_W`, `w = FACEPLATE_W`:
  - `slot: 'full'`: `[x_face, x_face + FACEPLATE_W]`
  - `slot: 'left'`: `[x_face, x_face + (FACEPLATE_W - 8) / 2]` (`236 px`)
  - `slot: 'right'`: `[x_face + (FACEPLATE_W + 8) / 2, x_face + FACEPLATE_W]` (`236 px`)
- **Right Mounting Ear**: `x_rightEar = x_face + FACEPLATE_W`, spanning `[x_rightEar, x_rightEar + EAR_W]`.
- **Right Vertical Raceway Duct**: `x ∈ [x_rightEar + EAR_W, x_rightEar + EAR_W + DUCT_W_RIGHT]`.

Along the vertical Y-axis for a rack with `U_max = rack.units` and a device at `(u, height)`:
- Row index `r` from the top (`0`-indexed):
  - If `numbering === 'bottom-up'`: `r = U_max - (u + height - 1)`
  - If `numbering === 'top-down'`: `r = u - 1`
- **Chassis Faceplate Box**:
  - `y_face(u, height) = y_topRail + r * U_PITCH`
  - `h_face(height) = height * U_PITCH - U_CHANNEL_H` (a `1U` device is `44px` tall; a `2U` server spans two `44px` units plus the internal `10px` seam = `98px` tall, preserving its `10px` exit channel beneath `u`).
- **Horizontal Inter-U Collector Channel** beneath the device:
  - `y_chan(u, height) = [y_face + h_face, y_face + h_face + U_CHANNEL_H]` (`10px` unobstructed corridor).

```mermaid
flowchart LR
  subgraph Ext["External Ruler"]
    R["42 .. 1\n32px + 20px gap"]
  end
  subgraph Cab["19-Inch Rack Cabinet Frame"]
    LD["Left Vertical\nRaceway Duct\n>= 48px (5px tracks)"]
    LE["Left Ear\n24px\n(cage dots)"]
    FP["Chassis Faceplate (480px × 44px per 1U)\n+ 10px Inter-U Horizontal Collector Channel Below"]
    RE["Right Ear\n24px\n(cage dots)"]
    RD["Right Vertical\nRaceway Duct\n>= 48px (5px tracks)"]
  end
  R --- LD --- LE --- FP --- RE --- RD
```

### 3.2 Vector port silhouettes and 4-state pre-attentive paint (`@marrow/visual`)

All port glyphs are crisp vector shapes centered on a `14px` horizontal pitch (`16px` for SFP+, `22px` for QSFP28/IEC) with `9px` `JetBrains Mono` (`tabular-nums`) port numbers positioned `3px` above top-row jacks and `3px` below bottom-row jacks:

- **RJ45 Keystone (`11×10px`)**: Stepped T-jack polygon `M-5.5,-4 H-2.5 V-5.5 H2.5 V-4 H5.5 V5 H-5.5 Z` (latch tab up on single-row and odd top switch rows; vertically mirrored latch tab down on even bottom switch rows so dual-row `2×12` blocks read authentically).
- **SFP+ / SFP28 Cage (`13×9px`)**: Landscape `rx="1.5"` cage with inner `9×5px` transceiver bevel.
- **LC Duplex Fiber (`11×10px`)**: Square `rx="1"` adapter sleeve with twin `2×3px` ferrule apertures.
- **IEC C13 / C14 Power (`16×11px`)**: Chamfered D-hexagon receptacle (`M-5,-5.5 H5 L8,-2 V5.5 H-8 V-2 Z`) with three pin slots.

#### Four-state pre-attentive jack hierarchy + restraint-first ear highlight

| Jack / Ear state | Light fill / stroke | Dark fill / stroke | Visual meaning (decoded from Patchdocs + `DESIGN.md`) |
| :--- | :--- | :--- | :--- |
| **0. `empty`** | Fill `#e2e2de` (`--line`), no stroke | Fill `#27272a` (`--line`), no stroke | Neither front nor rear wired; recedes into faceplate. |
| **1. `rear-only`** | Fill `#09090b` (`--ink`), inner `#f8f8f6` `2px` pip, **no front cord** | Fill `#e4e4e7`, inner `#09090b` `2px` pip, **no front cord** | Rear horizontal cable punched down (e.g. `A/03 → FB04/03`), front jack unpatched and available. |
| **2. `patched` (resting)** | Fill `#09090b` (`--ink`) + `1px` `--line-strong` (`0.40` α) collector stub | Fill `#fafafa` (`--ink`) + `1px` `--line-strong` (`0.42` α) collector stub | Patched on active face; produces a 2-second rack utilization heatmap without color noise. |
| **3a. `trace-peer`** | Fill `#0a71b1` (Night 600) or VLAN `link.color` | Fill `#58a9e9` (Night 400) or VLAN `link.color` | Connected port belonging to the currently selected device or filtered VLAN. |
| **3b. `focal-port`** | Fill `#b45309` / `#f2af54` Saffron + `2px` Saffron rounded pill halo | Fill `#f2af54` (Saffron 300) + `2px` `#f2af54` rounded pill halo | **At most one port at a time**: the single hovered or clicked port (`A/01`). |
| **Selected Device Ears** | Left/right `24px` ears fill `#0a71b1` (`#f8f8f6` dots); faceplate keeps `--panel` + `1.5px` `#0a71b1` border | Left/right `24px` ears fill `#58a9e9` (`#09090b` dots); faceplate keeps `--panel` + `1.5px` `#58a9e9` border | Never washes the `480px` faceplate in blue (`DESIGN.md` §2); highlights mounting ears only. |

### 3.3 Bus-bundled orthogonal raceway router (`layoutRackWiring`)

To prevent 24 parallel patch cords between `PatchPanel A` (`U36`) and `PBX02` (`U30`) from turning the vertical gutter into 24 parallel stripes, `@marrow/layout` routes cables using **Collector Trunk Bundling + 1D Interval-Graph Track Coloring**:

#### Step 1 — Deterministic left/right raceway duct partitioning (`chooseDuctSide`)

For an active-face cord connecting jack `(x_a, y_a)` on slot `A` to jack `(x_b, y_b)` on slot `B` (with faceplate midpoint `x_mid = x_face + FACEPLATE_W / 2`):
1. Compute left-duct Manhattan horizontal travel `cost_L = (x_a - x_leftEar) + (x_b - x_leftEar)` and right-duct travel `cost_R = (x_rightEar - x_a) + (x_rightEar - x_b)`.
2. Pick `'left'` if `cost_L < cost_R - 24`, `'right'` if `cost_R < cost_L - 24`.
3. Within the `24px` center deadband, keep cords belonging to the same `(deviceA, deviceB, portBlock8)` together on `'right'` (tie-broken deterministically by `compareIds`). As in the Patchdocs reference (`A/01..02` → Left Duct, `A/04..21` → Right Duct), left-edge ports exit left while center/right groups share one right collector trunk.

#### Step 2 — Collector trunk equivalence classes

Group all intra-face cords by **Collector Trunk Key**:
`trunkKey = "${minId}--${maxId}@${ductSide}"` (where `minId, maxId` are the sorted `deviceId` pair, or `${deviceId}--EXT@${ductSide}` for cross-face/out-of-rack bulkhead runs).
- All cords in one `trunkKey` (for example, the 11 right-going cords from `patch-a` at `U36` to `pbx02` at `U30`) merge onto **one shared Horizontal Collector Bus** in `U36`'s `10px` inter-U channel, ride **one shared Vertical Raceway Track** `x_track` from `U36` to `U30`, and fan upward from `U30`'s `10px` inter-U channel into each destination jack!
- Simultaneously, the router emits **both**:
  1. The merged `<path class="m-rack-trunk" data-trunk="...">` geometry (drawn in resting state and device-selection state so `11` cords render as **one crisp `1.75px` collector line** with `4px` tributary taps).
  2. Each individual link's exact 6-point orthogonal polyline `<path class="m-rack-cord" data-edge="...">` riding that collector geometry (hidden at rest, elevated to `2px` full contrast when hovering/selecting a **single port** `A/01` or filtering a **single VLAN**!).

#### Step 3 — Horizontal inter-U channel sub-lane assignment

Inside device `D`'s `10px` inter-U channel `[y_base, y_base + 10]`:
- Left-going trunks span X-interval `[x_leftDuctTrack, max(x_ports_L)]`; right-going trunks span `[min(x_ports_R), x_rightDuctTrack]`.
- Assign horizontal sub-lanes `y_bus = y_base + 4 + laneIdx * 3` via greedy 1D interval coloring on X-spans (non-overlapping left and right collectors share `y_base + 5`, keeping `95%` of U-channels to a single centered collector line). If a dense device originates `> 2` overlapping horizontal trunks toward the same duct, `layoutRackElevation` expands that U-boundary's `U_CHANNEL_H` by `(maxLanes - 2) * 3.5px` before computing final Y-coordinates so lanes never touch.

#### Step 4 — Vertical raceway track assignment (1D interval-graph coloring)

Each duct (`left` and `right` independently) receives a list of vertical trunk segments `S_i = { trunkKey, yTop: min(yBusA, yBusB), yBot: max(yBusA, yBusB) }`:
1. Sort segments deterministically by **vertical span length ascending**:
   `(a.yBot - a.yTop) - (b.yBot - b.yTop) || a.yTop - b.yTop || compareIds(a.trunkKey, b.trunkKey)`.
2. Maintain `trackEnds: Array<Array<[number, number]>> = []`. For each segment `[yTop, yBot]`, assign the lowest track index `t ≥ 0` where no existing interval `[y0, y1]` on track `t` satisfies `yTop < y1 + 4 && y0 < yBot + 4`.
3. Map track `t` (`0` = innermost lane adjacent to mounting ear) to world X:
   - Left Duct: `x_track(t) = x_leftEar - 10 - t * 5`
   - Right Duct: `x_track(t) = x_rightEar + EAR_W + 10 + t * 5`
4. **Why shortest-span-innermost works**: Adjacent-U patch cords (`SW01 U37 ↔ PBX01 U38`, `SW03 U29 ↔ PBX03 U28`) claim track `t = 0` (`10px` outside the ear) and exit immediately without crossing longer trunks; multi-U trunks (`PatchPanel A U36 ↔ PBX02 U30`) sit cleanly outside them on track `t = 1` or `t = 2` with zero collinear overlap.

#### Step 5 — Rounded orthogonal bends (`edgePath` fillets)

Every cord polyline `[(x_p1, y_p1_bottom), (x_p1, y_bus1), (x_track, y_bus1), (x_track, y_bus2), (x_p2, y_bus2), (x_p2, y_p2_bottom)]` compiles through `@marrow/visual`'s quadratic fillet generator (`r = 4px` at port-to-collector taps, `r = 6px` at collector-to-raceway corners).

### 3.4 Rack geometry linter (`@marrow/lint` `lintRackScene`)

`marrow validate` and `createSiteBuilder.geometryDefects()` run `lintRackScene(rackScene)` alongside `lintScene(topoScene)`. Any L1 defect fails compilation with `GeometryDefectError`:

- **L1 `rack-slot-overlap`**: No two active-face `RackSlotNode` faceplate boxes may overlap (`rectsOverlap(inflate(a.faceBox, -0.5), inflate(b.faceBox, -0.5))`).
- **L1 `cord-through-faceplate`**: No interior segment of any `RackCord` or `RackTrunk` may intersect any device's `faceBox` (`segmentIntersectsRect`); terminal vertical drop taps `[p0, p1]` may touch only their own port jack's bottom edge and exit straight into that slot's `U_CHANNEL_H`.
- **L1 `collinear-trunk-overlap`**: No two distinct `RackTrunk` vertical or horizontal segments may be collinear with intersecting intervals (`|x1 - x2| < 1.5` and overlapping Y-intervals, or `|y1 - y2| < 1.5` and overlapping X-intervals).
- **L1 `port-out-of-faceplate`**: Every `RackPortJack` bounding box must lie strictly inside its owning `RackSlotNode.faceBox` and clear sibling jacks by `>= 1.5px`.

### 3.5 Four-tier progressive disclosure state machine

| Interaction tier | Root / element classes | Cable & port rendering behavior |
| :--- | :--- | :--- |
| **1. Resting view** | Default | Trunks render at `1px` `var(--line-strong)` (`opacity: 0.38`); active ports fill `var(--ink)`; empty ports fill `var(--line)`; zero floating port labels. |
| **2. Device hover / select** | `html.focus-mode`, `.m-rack-slot.is-selected` | Selected device's left/right mounting ears fill `var(--m-accent)` (or Night `#58a9e9`); attached collector trunks elevate to top z-order at `1.75px` `var(--m-accent)` (`opacity: 1`); peer device jacks fill `var(--m-accent)`; unrelated trunks dim to `opacity: 0.14`. |
| **3. Single port hover / click** | `.m-rack-port.is-focal`, `.m-rack-cord.is-path` | Hovered/clicked jack gets the **single Saffron `#f2af54` `2px` pill halo**; only its exact 1-to-1 `<path class="m-rack-cord">` lights up at `2px` (`var(--edge)` / `var(--m-accent)`) while sibling taps on the same trunk fade to `opacity: 0.22`; peer endpoint jack gets a `2px` `--m-accent` ring. |
| **4. Sidebar VLAN spotlight** | `html.is-net-filter` (`sidebar.network` clicked) | Every jack and `<path class="m-rack-cord">` carrying `networkId` (access VLAN or trunk member VLAN list) lights up in that VLAN's exact `networks[].color` OKLCH swatch (`2px`), dimming non-member ports to `0.20`. |

---

## 4. End-to-end multi-hop trace and right inspector (`Ports` dossier)

### 4.1 Bidirectional physical + passive L1 graph traversal (`tracePortChain`)

Given any racked device `D` and physical port `P`, the runtime constructs an undirected physical adjacency map combining:
1. **External `Link` edges**: `(link.from.device, resolvedFromJack) ↔ (link.to.device, resolvedToJack)` tagged with `{ kind: 'cable', link }`.
2. **Synthetic passive pass-through edges**: For every device with `passthrough === '1:1'`, `(dev.id, 'front/' + k) ↔ (dev.id, 'rear/' + k)` tagged with `{ kind: 'passthrough', ratio: '1:1' }` (and for `mpo12-lc`, `rear/mpo1` fans into `front/1..6`, surfaced as breakout branches).

```typescript
export type HopRole =
  | 'active-origin'      // L2/L3/power source port (e.g. sw02:01, core-10g:sfp12)
  | 'passthrough'        // Passive manager or intermediate patch panel (e.g. pbx02:01)
  | 'focal-port'         // Currently inspected device port (e.g. patch-a:01 Front ⇄ Rear)
  | 'external-bulkhead'  // Out-of-rack wall box / zone transition (e.g. fb04:01 in Room SA)
  | 'terminal-endpoint'; // Leaf AP, desk jack, camera, server NIC, or powered PSU

export interface TraceHop {
  readonly deviceId: string;
  readonly deviceName: string;
  readonly portLabel: string;
  readonly rackId?: string;
  readonly u?: number;
  readonly face?: 'front' | 'back';
  readonly zoneName?: string;
  readonly role: HopRole;
  readonly linkIn?: DataLink; // physical cable arriving at this hop
}

export interface PortDossier {
  readonly portId: string;
  readonly displayNum: string; // e.g. "01", "sfp12", "out1"
  readonly jack: 'rj45' | 'sfp+' | 'qsfp28' | 'lc-duplex' | 'iec-c13' | 'iec-c14';
  readonly state: 'empty' | 'rear-only' | 'patched' | 'through-patched';
  readonly summaryPeer?: string; // e.g. "SW02:01 ↔ Desk DP05" or "Unpatched · → FB04:03"
  readonly vlanColor?: string;
  readonly mediaBadge: string;   // e.g. "2.5G · PoE++" or "10G SFP+" or "RJ45"
  readonly hops: readonly TraceHop[];
}
```

**Traversal rules**:
- Walk upstream from `front/P` (`walkHalfChain(D, 'front/' + P, visited)`) until hitting an active non-passthrough device or open terminal, and walk downstream from `rear/P` (`walkHalfChain(D, 'rear/' + P, visited)`) until hitting the far endpoint.
- Concatenate `[...reverse(upstream), focalHop, ...downstream]`. The `visited` key set (`"${deviceId}\0${terminalId}"`) guarantees `O(H)` termination even on misconfigured physical loops.
- If `upstream` is empty and `downstream` is non-empty on a passive patch panel, `state = 'rear-only'` and `summaryPeer = "Unpatched · → ${farHop.deviceName}:${farHop.portLabel}"` (matching ports `03` and `04` in the Patchdocs screenshot without cluttering the chain).

### 4.2 Curated Personal Design System `Ports` tab (`DESIGN.md` §1.2 & §5.2.4)

Patchdocs wraps every port in a `1px` bordered card and repeats site-prefix strings (`HQ/28/SL/RK001_M/`) six times per card. Marrow replaces that noise with a borderless hairline **`Ports`** tab inside `.m-inspector` (`Overview | Ports (18/24) | Neighbors | Config`, auto-promoted to `full` sheet detent on `< 768px` phones just like `Interfaces` and `Config`):

1. **Header Filter Bar**:
   - Compact `8px`-radius segmented filter pill: **`Wired (18)`** | **`All (24)`** (defaults to `Wired` so 48-port switches with 6 patched cords never force scrolling past 42 empty rows).
2. **Collapsed Scan Row (Strict 3-Data-Point Limit, `36px` height, `1px` hairline divider)**:
   - **Left**: `JetBrains Mono` `12px` tabular port badge (`01`, `sfp5`) + `6px` pre-attentive status/VLAN dot (solid OKLCH color when patched, hollow `1.5px` ring when `rear-only`, muted `--line` when `empty`).
   - **Center**: `Figtree` `13px` weight-500 end-to-end summary (`SW02:01 ↔ Ceiling Wi-Fi 7 AP`, or `--ink-dim` `Unpatched · → FB04:03` when rear-only) — **zero** repeated rack/site prefixes.
   - **Right**: `JetBrains Mono` `12px` `--ink-faint` capability token (`2.5G · PoE++`, `10G DAC`, `RJ45`).
3. **Expanded Multi-Hop Chain (`1px` Continuous Vertical Spine — Zero Nested Cards)**:
   - Clicking a port row (or clicking a jack directly on the rack SVG) expands that row inline along a single `1px` `--line-strong` vertical spine (matching `DESIGN.md`'s collapsible rail pattern):
     - `●` (`--up` Leaf / VLAN dot) **`UniFi Pro Max 16 PoE++`** `port1` · `2.5G · VLAN 10, 40 · PoE++`
     - `◉` (`#f2af54` Saffron focal ring) **`Keystone Patch Panel A`** `01` · `Front ⇄ Rear · U12`
     - `⇢` (`--ink-dim` zone transition) **`Ceiling Wi-Fi 7 AP`** `eth0` · `Office & Wireless`
   - Clicking any hop row selects and pans to that device (`camera.flyTo`), automatically flipping `Front | Back` if the hop is rear-mounted or switching `Rack → Topology` if the hop lives outside the cabinet.

---

## 5. Phased implementation plan across Marrow packages

### 5.1 Package touch matrix

| Package | Files added or updated | Responsibility |
| :--- | :--- | :--- |
| `@marrow/diagnostics` | `src/codes.ts` | Register permanent `MRW-E020..E024` and `MRW-W109..W111` codes. |
| `@marrow/model` | `src/index.ts`, `src/rack.ts` | Add `RackDef`, `DeviceRackPlacement`, `PortGroupDef`, `FaceplatePresetId`, `DeviceInterface.jack`, `Topology.racks`, `Topology.defaultView`, and `redactTopology()` rack coverage. |
| `@marrow/schema` | `src/zodSchema.ts`, `src/keys.ts`, `src/validate.ts`, `src/normalize.ts`, `src/presets.ts`, `src/ranges.ts` | Validate `racks:` & `device.rack:`, expand port ranges (`1-12`), resolve faceplate port maps, emit `MRW-E020..W111`. |
| `@marrow/scene` | `src/index.ts`, `src/rack-scene.ts` | Define `RackScene`, `RackCabinetFrame`, `RackSlotNode`, `RackPortJack`, `RackTrunk`, `RackCord`, `RackTerminationPill`. |
| `@marrow/layout` | `src/rack/index.ts`, `src/rack/faceplates.ts`, `src/rack/router.ts`, `src/project.ts` | Compute EIA-310 coordinates, jack positions, bus-bundled collector trunks, 1D interval-colored raceway tracks, and passive L1 logical topology contraction. |
| `@marrow/lint` | `src/index.ts`, `src/rack-lint.ts` | Enforce L1 `rack-slot-overlap`, `cord-through-faceplate`, `collinear-trunk-overlap`, `port-out-of-faceplate`. |
| `@marrow/visual` | `src/rack.ts`, `src/css.ts`, `src/hooks.ts`, `src/tokens.ts` | Resolve 4-state port fills, ear selection accents, Saffron focal port ring, `STAGE_HOOKS.rack*`, and rack CSS rules. |
| `@marrow/render-svg` | `src/rack-svg.ts`, `src/index.ts` | Pure deterministic SVG emitter for EIA-310 rails, external U-ruler, vector port silhouettes, collector trunks, and individual cord paths. |
| `@marrow/runtime` | `src/shared/page-contract.ts`, `src/shared/hash.ts`, `src/client/main.ts`, `src/client/rack-trace.ts`, `src/client/canvas-engine.ts` | Wire `Topology \| Rack` & `Front \| Back` toggles, `#v=rack;r=...` hash state, `tracePortChain()`, `Ports` inspector tab, and Canvas scale-tier parity. |
| `@marrow/site` | `src/builder.ts`, `src/chrome.ts`, `src/chrome/panels.ts`, `src/styles.ts` | Embed pre-rendered rack SVG stages (or scale-tier `RackScene` payload), render View Switcher + Stage HUD, run `lintRackScene` in `geometryDefects()`. |
| `@marrow/cli` & `@marrow/ui` | `packages/cli/src/index.ts`, `packages/ui/src/components/rack-elevation.tsx` | Add `--view rack --rack <id> --face <front\|back>` flags to `marrow snapshot`, plus standalone shadcn-compatible `<RackElevation />` React component for docs. |

### 5.2 Four shippable delivery phases

1. **Phase 1 — Model, Presets, Range Expansion & Validation (`@marrow/diagnostics`, `@marrow/model`, `@marrow/schema`)**:
   - Ship `racks:` and `devices[].rack` Zod schemas, the 17 faceplate archetype presets + custom `port_groups:`, deterministic `1-12` port-range unrolling, `projectLogicalTopology()` passive L1 contraction, and unit tests in `packages/schema/test/rack-validate.test.ts` covering `MRW-E020..E024` and `MRW-W109..W111`.
2. **Phase 2 — EIA-310 Geometry, Bus-Bundled Raceway Router & L1 Linter (`@marrow/scene`, `@marrow/layout`, `@marrow/lint`)**:
   - Implement `layoutRackElevation(topology, rackId, face)` with dynamic raceway duct width, horizontal collector bus sub-lanes, 1D interval-graph vertical track coloring, and `lintRackScene()`. Verify determinism (`LANG=da_DK` vs `en_US`) and zero L1 defects across dense 42U 48-port switch closets and 12U half-rack homelabs.
3. **Phase 3 — Vector Faceplate Renderer & Multi-View Shell (`@marrow/visual`, `@marrow/render-svg`, `@marrow/site`, `@marrow/runtime`)**:
   - Emit vector port silhouettes, external U-rulers, cage-nut ear highlights, and collector/individual cord `<path>` layers. Wire `Topology | Rack` and `Front | Back` controls, URL hash persistence, VLAN spotlight sync, and SVG/PNG blueprint export while keeping all existing `chrome.test.ts`, `tokens.test.ts`, `hooks-guard.test.ts`, and `boot*.test.ts` suites green.
4. **Phase 4 — Multi-Hop `Ports` Inspector Dossier, CLI Snapshots & Docs (`@marrow/runtime`, `@marrow/cli`, `@marrow/ui`, `docs/`)**:
   - Ship `tracePortChain()` and the borderless `1px`-spine `Ports` inspector tab (`Wired | All`), add `marrow snapshot --view rack`, upgrade `docs/demos/homelab.yaml` with `12U` physical rack metadata, and publish `<RackElevation />` in `@marrow/ui` and `marrowdiagram.vercel.app` documentation.
