# Marrow Network UI — Hardware Composition Standard & Delivery SOP

`@marrow/ui` (`https://marrowdiagram.vercel.app/r/{name}.json`) is Marrow's copy-owned React & precision-SVG network hardware component library, built on the `shadcn/ui` registry specification (`b4iTlAlqi` / `base-rhea` OKLCH neutral foundation) and physical rack/enclosure standards (**ANSI/EIA-310-E**, **IEC/EN 60715 TS35**, **SFF-8431/8665**, and **NetBox `devicetype-library`** slugs).

---

## 1. Audited Mechanical Coordinate System (`2.321 u/mm` CAD Scale)

All physical hardware components share a single deterministic SVG coordinate system (`packages/ui/src/components/hardware-defs.tsx`) so standalone connectors, multi-port banks, `1U–4U` chassis units, and `42U` `<RackElevation />` assemblies align with zero cumulative drift.

| Dimension / Token | Audited Value | Physical Standard & Mathematical Guarantee |
| :--- | :--- | :--- |
| **`CAD.uPitch`** | **`96u`** per rack unit (`1U=96`, `2U=192`, `3U=288`, `4U=384`) | Linear `N × 44.45 mm` pitch (`2.16 u/mm` vertical); `2 × 1U` (`192u`) equals `1 × 2U` (`192u`) with zero rail drift. |
| **`CAD.bezelInsetY`** | **`2u`** top + **`2u`** bottom (`bezelH = 96 * U - 4`) | `92u` (`1U`), `188u` (`2U`), `284u` (`3U`), `380u` (`4U`) faceplate height with `4u` inter-chassis shadow reveal. |
| **`CAD.earWidth` & `earHoleOffsetsY`** | **`48u`** ears; holes at **`[14u, 48u, 82u]`** per `96u` | ANSI/EIA-310-E asymmetric `0.5" - 0.625" - 0.625"` (`28u / 34u / 34u`) `#10-32` / M6 cage-nut hole cadence. |
| **`rack-19in` (`span="full"` / `"half"`)** | `full`: **`1024u`** body (`1120u` ear-to-ear)<br>`half`: **`504u`** body (`2 × 504u + 16u` joiner = `1024u`) | `482.6 mm` standard `19"` panel width (`441.2 mm` max chassis body); twin half-rack units mount in `1U`. |
| **`rack-10in`** | **`512u`** body (`608u` ear-to-ear with `2 × 48u` ears) | `512u = 1024u / 2` — exact binary half of `19"` body sharing identical `48u` EIA rack ears. |
| **`desktop`** | `compact`: **`384u`** · `standard`: **`512u`** · `wide`: **`680u`** | Earless `6u` chamfered aluminum/steel shell, optional `8u` top passive heatsink crown, `6u` elastomer feet. |
| **`din-rail`** | **`168u \| 224u \| 280u` × `336u`** portrait | Front vertical port column + top/bottom 6-pin Phoenix terminal block; `back` IEC 60715 `TS35 × 7.5 mm` (`82u`) DIN channel + spring release latch. |
| **`modular-slot`** | **`480u` × `84u`** (or parent bay aperture) | Frameless hot-swap line-card / supervisor sled with left/right die-cast ejector levers and captive thumbscrews. |
| **Compact `1U` `2×N` Port Pitch** | `rj45`: **`34u`** · `sfp+`: **`36u`** · `qsfp28`: **`52u`**<br>Dual-row cavity: **`2 × 36u + 4u` rib = `76u` `<= 92u`** | Fits `48× RJ45 + 4× SFP28` (`24×34 + 3×10 + 2×38 + 68 + 34 <= 1024u`) and `32× QSFP28` (`16×52 + 192 = 1024u`) inside `1U`. |

---

## 2. Four-Layer Open Composition Grammar

```txt
Layer 4 · Assemblies & Fabrics     <RackElevation /> · <SpineLeafFabric /> · <HaCluster /> · <MarrowEmbed />
                                      ▲ mounts linear 96u×U devices + routes cables to PortAnchorMap (x, y)
Layer 3 · Turnkey Hardware Units   <PatchPanel /> · <SwitchUnit /> · <FirewallUnit /> · <RouterUnit /> · <ServerUnit /> · <PduUnit />
                                      ▲ composes strictly from <ChassisFrame /> + Layer 2 bays (zero custom bezel rects)
Layer 2 · Enclosures & SVG Bays    <ChassisFrame /> · <PortBank /> · <DriveBay /> · <LcmScreenBay /> · <PsuModuleBay /> · <VentGrilleBay />
                                      ▲ mounts atomic .portSpec & .baySpec inside 1 unified coordinate <svg>
Layer 1 · Atomic Primitives        <Rj45Port /> · <SfpPort /> · <QsfpPort /> · <PonPort /> · <ConsolePort /> · <UsbCPort /> · <SerialPort /> · <PowerPort /> · <WirelessPort /> · <VirtualPort />
```

### Dual-Runtime & SVG Purity Rules

1. **Zero HTML Boxes Inside Hardware SVGs**: Mounted ports, LEDs, OLED screens, drive caddies, and PSU modules render strictly as SVG `<g>` sub-trees inside the parent enclosure's single `<svg>` (`container.querySelectorAll('svg button, svg div').length === 0`).
2. **Colon-Free Deterministic SVG `<defs>` IDs**: Sanitize React `useId()` via `sanitizeSvgId(rawId, idPrefix)` (`/[^a-zA-Z0-9_-]/g -> ''`) so `url(#...)` `<linearGradient>` and `<pattern>` references work identically in React DOM, Safari, serialized SVG exports, and Marrow's `:5200` headless SSR compiler.
3. **Roving-`tabIndex` SVG `<g>` Keyboard Matrix**: Interactive `<g role="button">` ports implement roving `tabIndex` (`0` on the active/first port, `-1` on siblings), `aria-label`, `aria-pressed`, `Enter`/`Space` to pin telemetry, and `ArrowLeft` / `ArrowRight` / `ArrowUp` / `ArrowDown` navigation across ports.
4. **3-Level Progressive Customization API**:
   - **Level 1 (`preset`)**: 1-prop industry presets (`preset="48x-rj45-4x-sfp28"`, `preset="10in-8x-rj45-2x-sfp+"`, `preset="din-rail-6x-industrial"`).
   - **Level 2 (`modules[]` + `ports[]` / `fromNetBoxDeviceType()`)**: JSON/YAML-serializable bay descriptors and sparse port telemetry (including NetBox media slugs like `1000base-t`, `10gbase-x-sfpp`, `100gbase-x-qsfp28`, `iec-60320-c14`).
   - **Level 3 (Auto-Flow `<ChassisFrame>` JSX)**: Child bays auto-pack left-to-right with configurable `gap`, support `align="right"` for uplinks/PSUs, and accept an optional explicit `x` override.
5. **Deterministic Bore Coordinates (`PortAnchorMap`)**: Layout planners compute exact `(x, y)` bore centers in chassis SVG units for every port so Layer 4 patch cords snap cleanly without DOM measurement.

---

## 3. Canonical 6-Category Static Architectural Taxonomy

Marrow diagrams are **declarative architectural & physical hardware specifications — never live NOC telemetry dashboards**. Every component page under `docs/content/docs/ui/(components)/` lives inside one of six physical/architectural category directories (zero simulated live metrics such as `°C`, `TX/RX dBm`, live wattage/load `%`, battery countdowns, `ms` RTT, or session uptimes):

1. `ports/` — Atomic physical & logical port connectors (`rj45-port`, `sfp-port`, `qsfp-port`, `pon-port`, `console-port`, `usb-c-port`, `serial-port`, `power-port`, `wireless-port`, `virtual-port`).
2. `modules/` — Universal chassis enclosures & interior hardware bays (`chassis-frame`, `drive-bay`).
3. `racks/` — Rack-mounted & industrial hardware units (`patch-panel`, `switch-unit`, `firewall-unit`, `router-unit`, `server-unit`, `nas-unit`, `ups-unit`, `pdu-unit`, `rack-elevation`).
4. `cabling/` — Terminated patch cords, ADR-0009 diagram links, DAC/AOC breakouts, LACP bundles, 8P8C pinouts (`cable-badge`, `patch-cord`, `network-link`, `breakout-harness`, `lag-bundle`, `pinout-strip`).
5. `devices/` — Hugging expandable diagram nodes & non-rack field hardware (`device-node`, `access-point`, `ont-modem`).
6. `addressing/` — Static IEEE 802.1Q / QinQ VLAN badges & trunk bars, interface tags, and CIDR partition maps (`vlan-badge`, `interface-tag`, `subnet-bar`).

---

## 4. Standard Operating Procedure (SOP): Delivering Any New Device

### Step 0 — Classification Decision Matrix

- **Case A (SKU / Layout Variant of Existing Class)**: Add a declarative preset to the existing unit (`<SwitchUnit />`, `<PatchPanel />`, etc.) and 1 `<ShowcaseItem>` specimen. Do **not** create a duplicate component file.
- **Case B (New Connector or Interior Bay)**: Add 1 atomic file in `packages/ui/src/components/<slug>.tsx` exposing `.portSpec` or `.baySpec` + 1 zero-prose page under `ports/` or `modules/`.
- **Case C (New Hardware Class)**: Compose strictly from `<ChassisFrame />` + Layer 1/2 SVG bays (or unified orthographic CAD `<svg>` for non-box radomes like `<AccessPoint />`) + 1 zero-prose page under `racks/` or `devices/`.
- **Case D (Static Cabling / Addressing Primitive)**: Build with single-surface `1px`-hairline Tailwind CSS + inline SVG under `cabling/` or `addressing/` (never build live NOC telemetry cards or HTML mini-diagrams that belong on the `:5200` topology canvas).

### 6-Stage Certification Gate

1. **Taxonomy**: Component in `packages/ui/src/components/<slug>.tsx`; docs in `docs/content/docs/ui/(components)/<category>/<slug>.mdx` with `meta.json` + category `index.mdx` tile.
2. **SVG & Token Purity**: Zero `lucide-react`, zero Three.js/WebGL, zero inner HTML `<button>`/`<div>` inside `<svg>`, colon-free `sanitizeSvgId()`, roving `tabIndex`, `>= 12px` HTML font floor, `tabular-nums` mono, and 6 OKLCH signal colors only.
3. **3-Level API + Anchors**: Supports `preset`, declarative `modules[]`/`ports[]`, and JSX composition, forwards `className`, and exposes deterministic port anchors where applicable.
4. **Deduplicated Registry Entry**: Registered in `scripts/build-registry.mjs` shipping only its own `files[]` and referencing sibling primitives via `registryDependencies` (`https://marrowdiagram.vercel.app/r/<dep>.json`), verified with `marrow add`.
5. **Zero-Prose `1px` Hairline Grid ⇄ List Showcase**: Uses `<ShowcaseGrid>` + `<ShowcaseItem>` (Grid/List toggle, code viewer, CLI copy), `## Installation`, and `## Props` — **zero prose paragraphs**.
6. **Automated Test & Recursive Update**: Passes `npm run compile`, `npx vitest run packages/ui packages/cli/test/cli.test.ts`, and `(cd docs && npx tsc --noEmit)`. Any new taste rule or edge case is codified in `.agents/skills/marrow-ui/SKILL.md` and `packages/ui/test/ui-contract.test.ts` on the same turn.
