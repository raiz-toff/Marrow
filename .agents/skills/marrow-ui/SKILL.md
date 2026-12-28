---
name: marrow-ui
description: >-
  Author, refactor, and certify reusable network-engineering React components
  for `@marrow/ui` and the `/r/{name}.json` shadcn registry, keeping 1:1 visual
  parity with Marrow's compiled HTML diagrams and enforcing recursive taste
  updates via `packages/ui/test/ui-contract.test.ts`.
---

# Marrow Network UI — Component Standard, Universal Hardware Grammar & Delivery SOP

Load this skill whenever designing, building, or refining any component in `packages/ui/`, `scripts/build-registry.mjs`, or `docs/content/docs/ui/**`. Pair with `.agents/skills/shadcn/SKILL.md` when composing `@base-ui/react` primitives, and consult `docs/UI_STANDARD.md` for full mechanical tables.

## 1. Four-Layer Composition Grammar & Audited CAD Geometry (`2.321 u/mm`)

Never trap a reusable hardware primitive inside a monolithic card, and never hand-draw ad-hoc chassis rectangles outside `<ChassisFrame />`. Compose strictly upward from `hardware-defs.tsx`:

1. **Layer 0 — CAD Substrate (`@marrow/hardware-defs`)**:
   - **Linear Vertical U Pitch**: `CAD.uPitch = 96` (`1U = 96u`, `2U = 192u`, `3U = 288u`, `4U = 384u`), `CAD.bezelInsetY = 2` (`bezelH = 96 * U - 4`), and asymmetric EIA-310 3-hole ear cadence **`[14u, 48u, 82u]`** per `96u` (`48u` ear width).
   - **5 Canonical Form Factors**:
     - `rack-19in` (`span?: 'full' | 'half'`): `1024u` full body (`1120u` ear-to-ear) or `504u` half-rack body (`2 × 504u + 16u` joiner = `1024u`).
     - `rack-10in`: **`512u`** body (`608u` ear-to-ear = exact `0.5 × 19"` body).
     - `desktop`: earless `384u` (`compact`) | `512u` (`standard`) | `680u` (`wide`), optional `8u` top heatsink fin crown + `6u` feet.
     - `din-rail`: `168u | 224u | 280u × 336u` portrait enclosure with Phoenix terminal header and `face="back"` `82u` TS35 DIN channel + spring release latch.
     - `modular-slot`: `480u × 84u` frameless hot-swap line-card / supervisor sled with ejector levers.
   - **Compact `1U` Dual-Row (`2×N`) Port Pitches**: `rj45: 34u`, `sfp+: 36u`, `qsfp28: 52u` (dual-row cavity height `2 × 36u + 4u` rib = `76u <= 92u`) so `48× RJ45 + 4× SFP28` and `32× QSFP28` fit `1024u × 92u` cleanly.
   - **Colon-Free SVG IDs**: Always sanitize IDs via `sanitizeSvgId(useId(), idPrefix)` (`/[^a-zA-Z0-9_-]/g -> ''`) — never emit raw React `:r1:` colons inside `url(#...)`.
2. **Layer 1 — Atomic Connectors (`ports/`)**: `<Rj45Port />`, `<SfpPort />`, `<QsfpPort />`, `<PonPort />`, `<ConsolePort />`, `<UsbCPort />`, `<SerialPort />`, `<PowerPort />`, `<WirelessPort />`, `<VirtualPort />` (each works standalone as `<svg>` AND exposes `.portSpec`).
3. **Layer 2 — Enclosures & Auto-Flow SVG Bays (`modules/`)**: `<ChassisFrame />` (auto-flow left/right bay cursor with `align="right"` and optional `x` override), `<PortBank />` / `<PortGroup />` (`rows: 1 | 2`, `numbering: 'odd-even-vertical' | 'row-major' | 'bottom-up'`, `density: 'standard' | '1u-compact'`), `<DriveBay />`, `<LcmScreenBay />`, `<StatusLedCluster />`, `<VentGrilleBay />` (`<pattern>`-backed mesh), `<PsuModuleBay />`, `<PcieBracketBay />`.
4. **Layer 3 — Turnkey Hardware Units (`racks/` & `devices/`)**: `<PatchPanel />`, `<SwitchUnit />`, and future appliances composed strictly from `<ChassisFrame />` + Layer 2 bays, supporting **Level 1 (`preset`)**, **Level 2 (`modules[]` + `ports[]` + `fromNetBoxDeviceType()`)**, and **Level 3 (JSX children)** plus deterministic `PortAnchorMap` `(x, y)` bore centers.

## 2. New-Device Decision Matrix (Zero Redundant Files)

Before creating any file for a user device request, classify it:
- **A. SKU / Port-Count Variant of Existing Class** (e.g. *"48p PoE TOR"*, *"32× QSFP28 spine"*, *"10-inch 8p switch"*) → Add a preset to `<SwitchUnit />` (or matching unit) + 1 `<ShowcaseItem>`.
- **B. New Atomic Connector or Bay** (e.g. *"MPO-24 port"*, *"E1.S NVMe bay"*) → Add 1 file in `ports/` or `modules/` exposing `.portSpec` / `.baySpec` + 1 dedicated zero-prose page.
- **C. New Distinct Hardware Class** (e.g. *"2U UPS"*, *"1U Switched PDU"*) → Compose from `<ChassisFrame />` + Layer 1/2 bays + 1 dedicated zero-prose page under `racks/` or `devices/`.
- **D. Static Cabling / Addressing Primitive** → Single-surface `1px`-hairline Tailwind CSS + inline SVG under `cabling/` or `addressing/` (never build live NOC monitoring cards or standalone HTML mini-topologies that belong on the `:5200` canvas).

## 3. Canonical Visual & Accessibility Contract (`b4iTlAlqi` / `base-rhea`)

- **Zero HTML Inside Hardware SVGs**: `querySelectorAll('svg button, svg div').length === 0`. Interactive SVG `<g role="button">` ports implement roving `tabIndex` (`0` active, `-1` siblings), `aria-label`, `aria-pressed`, `Enter`/`Space` pin, and `ArrowLeft/Right/Up/Down` keyboard navigation.
- **Pure Neutral Surfaces & Zero Custom Global Vars**: Standard `shadcn/ui` tokens only (`bg-background`, `bg-card`, `bg-muted`, `border-border`, `text-foreground`, `text-muted-foreground`), zero `--marrow-*` global CSS vars, zero `fd-*` leaks.
- **Typography & Icons**: `@phosphor-icons/react` only (never `lucide-react`); `Inter` (`>= 12px` / `text-xs` floor on HTML chrome) + `JetBrains Mono` (`font-mono tabular-nums`) strictly for machine tokens (ports, IPs, CIDRs, VLANs, speeds, wattage).
- **6 OKLCH Signal Colors Only (Small Signals)**: Leaf `#4cbc64`/`#1f883d` (`up`), Saffron `#f2af54`/`#b45309` (`degraded`/PoE/power), Ember `#fc7145`/`#c93b2b` (`down`/alert), Aqua `#19A9B8`/`#0B7480` (optical/routed/console), Night `#58a9e9`/`#0a71b1` (access LAN), Neutral `#737373` (idle/unpatched; dashed for `virtual`).
- **Static Architectural Data Only (Zero Fake Live Telemetry Slop)**: Marrow diagrams are declarative, not live NOC dashboards. Only surface static architectural/physical specs authored by the user (`hostname`, `model`, `IP/CIDR`, `VLAN`, `port → peer:port`, `speed`, `media`, `PoE` class, rated `VA`/`W`/`TB` capacity). Never invent or display live runtime metrics (`°C`, `TX/RX dBm`, live `W` draw / `%` load, battery `44m` runtime countdowns, `ms` RTT, BGP uptime / `rx/tx` prefix tickers, or live client counts).
- **Hardware & Node Layout Restraint**:
  - Compact nodes/chips must hug content (`w-fit`) with crisp `5–6px` inset LEDs and `1px` hairline dividers — never force dead `min-w-56` whitespace, oversized corner-hanging status dots, or nested `"2/2P ⌄"` pill buttons inside cards.
  - **Concentric Corner Radii (`R_outer = R_inner + inset`)**: Never stack identical `rounded-2xl` curves inside each other or pair asymmetric `X ≠ Y` corner padding (`px-3.5` vs `py-2`). Step nested corners down concentrically with equal corner insets (`rounded-3xl` `16px` outer block + `6px` `py-1.5 pr-1.5` inset → `rounded-xl` `10px` `TabsList` track + `3px` `p-[3px]` `h-full` inset → `rounded-lg` `7px` active `TabsTrigger`).
  - **Flatten `<React.Fragment>` Before Auto-Flow Bay Packing**: Always unwrap `<>...</>` fragments via `flattenElementChildren()` (`hardware-defs.tsx`) in `<ChassisFrame />`, `<PortBank />`, and `<RackElevation />` — `React.Children.toArray` leaves fragments intact, which collapses sibling bays onto the same `x` coordinate.
- **Hardware Anodized Finish vs. Flat `shadcn` Chrome**:
  - **Hardware Gets Matte Anodized Depth**: All physical hardware surfaces (`ChassisFrame`, `PatchPanel`, `RackElevation`, rack appliances, `AccessPoint`, `OntModem`, and `DeviceNode` body/port-deck) use the monotonic top-down matte anodized gradient (`#${uid}-chassis` / `getAnodizedSurfaceStyle`) + subtle `1px` top bevel highlight (`HW_BEVEL`) + restrained `HW_STROKE` (`10%` `--foreground` max) — **never** `>= 24%` pale-silver strokes or bottom-bright shiny cylinder gradients. Every hardware unit accepts `surfaceColor?: string` and respects optional `--hw-surface` scoping (falling back cleanly to `--card`/`--muted` with zero `--marrow-*` global CSS vars).
  - **Borderless Pure-SVG Physical Devices**: Non-rack physical appliances (`AccessPoint`, `OntModem`) must render as borderless unified `<svg>` CAD hardware blueprints with an optional sibling flat `shadcn` readout pill (`gap-2`) — never trap hardware SVGs inside an outer flat HTML `border bg-card` wrapper card.
  - **UI Chrome & Logical Badges Stay Flat**: Logical addressing badges (`VlanBadge`, `VlanTrunkBar`, `SubnetBar`, `InterfaceTag`), sibling readout strips, and `ShowcaseGrid` / `UiStorefront` containers remain flat `shadcn` (`bg-card` / `bg-muted`, zero anodized gradients).
- **Hard Bans**: No `purple-*`/`indigo-*`/`violet-*`/`slate-*`, no Three.js/WebGL, no `drop-shadow`, no `animate-ping`, no `-translate-y-*` bounce, no `asChild`, no `rounded-sm`/`rounded-md`.

## 4. Deduplicated Registry & Zero-Prose `1px` Hairline Showcase

1. **Deduplicated `registryDependencies` (`scripts/build-registry.mjs`)**:
   - Every registry item ships **only its own `files[]`** (`ui/<name>.tsx`, plus `ui/topology-types.ts` only on leaf foundation items or via `hardware-defs`) and declares sibling items in `registryDependencies` (`https://marrowdiagram.vercel.app/r/<dep>.json`).
   - `marrow add` resolves `registryDependencies` transitively so both `npx shadcn@latest add` and `npx marrow add` install complete, collision-free file trees.
2. **6 Canonical Docs Folders & Zero LLM Prose**:
   - Docs live strictly under `docs/content/docs/ui/(components)/{ports,modules,racks,cabling,devices,addressing}/` (every active folder has `meta.json` + `index.mdx`).
   - Every `.mdx` page renders inside `<ShowcaseGrid>` (`1px` `--border` hairline Bento Grid ⇄ List toggle) + `## Installation` + `## Props` with **zero prose paragraphs** (enforced by `ui-contract.test.ts`).

## 5. Fast Certification & Recursive Update Loop

Run on every UI change (skip `npm run demos` until final release):
```bash
npm run compile && npx vitest run packages/ui packages/cli/test/cli.test.ts && (cd docs && npx tsc --noEmit)
```
`touch` modified `docs/` files in WSL for immediate `:3000` HMR. Whenever user feedback refines a rule or catches a flaw, update this `SKILL.md` and add an assertion in `packages/ui/test/ui-contract.test.ts` in the **same turn**.
