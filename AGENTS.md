# Marrow — Agent Operating Router

Marrow compiles declarative network topology YAML (`input/*.yaml`) into self-contained, interactive, offline HTML network diagrams, paired with a `shadcn/ui`-compatible documentation & component registry (`docs/`, `@marrow/ui`).

## Product Scope & Hard Boundaries
- **100% Automated Compiler (Zero Drag-and-Drop / Zero Manual Editor)**: Marrow is strictly a declarative YAML-to-diagram compiler driven by YAML, CLI, and AI agents. Never build manual drag-and-drop node editors, manual cable-drawing UIs, or browser editing playgrounds.
- **Pure Diagram Tool (No NSoT / IPAM / Live Monitoring Platform)**: Keep Marrow focused strictly on diagram compilation, physical/architectural visual semantics, and static/interactive artifacts.
- **Static Architectural Facts Only (Zero Fake Live Telemetry Slop)**: Marrow renders declarative architecture and physical wiring data authored by the user (hostnames, models, IPs/CIDRs, VLANs, port assignments, `peer:port`, line rates, cable media, PoE class, rated PSU/UPS/drive capacity). **Never** add simulated live NOC/SNMP telemetry metrics (`°C` temps, `TX/RX dBm` optical readings, live wattage/load `%`, battery runtime countdowns, `ms` RTT, session uptimes, prefix counters, or connected client counts) to any UI component or diagram surface.

## Design System & Progressive UI Rules (`shadcn` Preset `b4iTlAlqi`)

All surfaces — compiled HTML diagrams (`@marrow/visual`, `@marrow/site`, `@marrow/runtime`), React registry components (`@marrow/ui`), and UI docs (`docs/`) — share **one** canonical `shadcn/ui` foundation. Load `.agents/skills/shadcn/SKILL.md` before running `shadcn` CLI or composing primitives.

### 1. Canonical Preset & Tokens (`b4iTlAlqi` in `docs/components.json`)
- **Style & Primitives**: `base-rhea` on `@base-ui/react` (use `render={...}` composition, never Radix `asChild`).
- **Neutral Surfaces (Zero Navy / Blue-Grey)**:
  - Light: `--background` / `--card` `#ffffff` (`oklch(1 0 0)`), `--sidebar` `#fafafa` (`oklch(0.985 0 0)`), `--muted` `#f5f5f5` (`oklch(0.97 0 0)`), `--border` `#e5e5e5` (`oklch(0.922 0 0)`), `--foreground` `#0a0a0a`.
  - Dark: `--background` `#0a0a0a` (`oklch(0.145 0 0)`), `--card` / `--sidebar` `#171717` (`oklch(0.205 0 0)`), `--muted` `#262626` (`oklch(0.269 0 0)`), `--border` `#262626` (`oklch(1 0 0 / 10%)`), `--foreground` `#fafafa`.
  - Keep global CSS strictly to standard `shadcn/ui` variables (`@marrow/theme`). Never pollute global themes with custom `--marrow-*` variables; domain status/cable colours live inside components and `@marrow/visual`.
- **Radius Scale (`small`, `--radius: 0.45rem` / `7.2px`)**:
  - `rounded-2xl` (`13px` / `--radius-xl` in `@marrow/site`): Inset stage & inspector shell cards, `Button`, `TabsList` & `TabsTrigger` (borderless `bg-muted` track, `dark:border-input dark:bg-input/30` active trigger), `Badge`, `DropdownMenuContent`, camera dock, minimap, and dialogs.
  - `rounded-xl` (`10px` / `--radius-lg`): Dropdown items, port cells, camera dock buttons, and inner cards.
  - `rounded-lg` (`7.2px` / `--radius`): `Kbd` (borderless `bg-muted`), sidebar nav/VLAN rows, and mono IP/ID chips.
- **Typography & Icons**:
  - `Inter` (`--font-sans`, sentence case, `12px` minimum chrome font size) + `JetBrains Mono` (`--font-mono`, `tabular-nums` strictly for IPs, CIDRs, VLANs, speeds, ports, device IDs, and CLI blocks).
  - `@phosphor-icons/react` (`iconLibrary: "phosphor"`) exclusively across `docs/` and `@marrow/ui` — never mix `lucide-react`.
- **Signal Palette & Restraint**:
  - Use colour strictly as a small pre-attentive signal (`6–8px` dot or `1.5–3px` stroke) from Marrow's OKLCH families: Aqua `#19A9B8`/`#0B7480`, Night `#58a9e9`/`#0a71b1`, Leaf `#4cbc64`/`#1f883d`, Saffron `#f2af54`/`#b45309`, Ember `#fc7145`/`#c93b2b`, Neutral `#737373`.
  - **Banned**: Off-palette purple/indigo, neon glows, `drop-shadow`, full-element `animate-ping`, hover bounce (`translateY(-1px)`), `"Key:"` label spam, uppercase micro-headers, and nested boxes-in-boxes. Enforce a **3-data-point scan limit** on compact nodes and list rows.

### 2. Shell Architecture (`UI → Foundation → App Shell` ⇄ `@marrow/site`)
- **Desktop & Tablet (`>= 768px`)**: `--sidebar` outer gutter frame, borderless `256px` (`16rem`) collapsible left sidebar (`menuAccent: "subtle"` neutral `bg-muted` active rows, `<DropdownMenu>` `View / Export / Help` menubar), `rounded-2xl` inset diagram card (`48px` command bar with outline `Search devices…` + borderless `Ctrl K` `<kbd>` and a **single** ghost sun/moon icon button), and a **separate sibling `rounded-2xl` right inspector card** with:
  - Smooth `250ms` `width / margin / opacity` slide open & close matching the left sidebar (locked inner `min-width` so content never squishes).
  - Outer `8px`-gutter drag handle to resize inspector width, plus resizable 2-device split (`ResizablePanelGroup` / `.m-inspector-split`) inside the same card with independent per-pane Pin/Unpin and instant `×` Close on every pane.
- **Phone (`< 768px`)**: `52px` top mobile header bar on `--bg-raise` + `8px`-inset `rounded-2xl` stage card + non-modal in-card pull-up bottom-drawer inspector.

### 3. Progressive Evolution & Zero-Drift Workflow
1. **1:1 Showcase ⇄ Compiler Parity**: Whenever refining shell or node/link visuals, apply the full `base-rhea` treatment (surfaces, radii, borders, typography, icons, and interaction states — never colours alone) across both `docs/` / `@marrow/ui` and `@marrow/site` / `@marrow/visual` / `@marrow/runtime` so `:3000` and `:5200` never drift.
2. **Strict Registry Boundary (`UI → Components` vs Foundation/Upstream)**:
   - Never list upstream `shadcn/ui` or third-party primitives (`tabs`, `sidebar`, `resizable`, `dropdown-menu`, etc.) under `UI → Components` or `scripts/build-registry.mjs`, even when themed with `b4iTlAlqi`.
   - Never list non-reusable shell internals (such as the Inspector) as standalone components; keep them inside the App Shell.
   - Reserve `UI → Components` strictly for reusable, Marrow-engineered network domain components.
3. **Step-by-Step Pacing & 4-Layer Hardware Grammar**: Grow `@marrow/ui` progressively (`Layer 0: @marrow/hardware-defs` `96u×U` linear CAD pitch → `Layer 1: ports/` `.portSpec` → `Layer 2: modules/` `<ChassisFrame />` & `<PortBank />` across 5 form factors → `Layer 3: racks/ & devices/` turnkey presets + NetBox adapter) following `docs/UI_STANDARD.md` and `.agents/skills/marrow-ui/SKILL.md`. Classify every new device request via the SOP Decision Matrix (Preset vs. New Atom/Bay vs. New Class vs. Logical Schematic) and deduplicate sibling primitives via `registryDependencies`.
4. **Pure Precision Vector SVG Hardware (Zero Three.js / WebGL / Inner HTML)**: Craft physical hardware primitives directly as industrial-design inline `<svg>` components using exact `<circle>`, `<rect rx>`, `<path>`, `<pattern>`, colon-free `sanitizeSvgId()` `<linearGradient>` depth, and roving-`tabIndex` SVG `<g role="button">` keyboard navigation (zero HTML `<button>`/`<div>` inside `<svg>`). Never use Three.js polygon projection or runtime WebGL.
5. **Recursive Rule & Taste Enforcement**: Whenever user feedback refines a design rule or catches a flaw, update `.agents/skills/marrow-ui/SKILL.md` and add an automated check in `packages/ui/test/ui-contract.test.ts` in the **same turn** so mistakes never repeat.
6. **UI Docs Minimalism (`ui.shadcn.com` Standard)**: Keep `/docs/ui/**` pages razor-clean: 1-line description, live interactive preview, 1-line install command, and compact props table. No philosophy essays and no `fd-*` Fumadocs token leaks inside UI previews.
7. **Fast Iteration (Defer `npm run demos`)**: During live UI/compiler work, only run `npm run compile` + targeted `vitest` + dev server reload (`127.0.0.1:5200` & `127.0.0.1:3000`). Run `npm run demos` once at the end when changes are finalized.

### 4. Known Gotchas (Check Proactively)
- **RSC `"use client"` on Added `shadcn` Primitives**: After `npx shadcn@latest add`, verify generated `docs/components/ui/*.tsx` files importing `@base-ui/react/*` or `@phosphor-icons/react` carry `"use client"` at line 1.
- **`react-resizable-panels` v4 Units & Props**: Numeric sizes (`minSize={280}`) are **pixels**; percentage sizes must be strings (`defaultSize="50%"`, `minSize="30%"`); `ResizablePanelGroup` uses `orientation="horizontal" | "vertical"`, not `direction`.
- **Runtime Selector Guard (`hooks-guard.test.ts` & `boot-harness.ts`)**: Never pass raw `.m-*` or `[data-*]` literals to `querySelector(All)` or `closest` in `packages/runtime/src/client/*.ts` (or in boot tests) outside `HOOKS`, `STAGE_HOOKS`, or `RUNTIME_OWNED`; hold direct JS element references for runtime-created DOM nodes.
- **Document Click-Away (`setupClickAway`) on Sibling Chrome**: Any interactive handle or control mounted outside `HOOKS` containers (such as `.m-inspector-resizer` between `.m-main-column` and `.m-inspector`) MUST be excluded in `setupClickAway` and call `stopPropagation()` on `pointerdown` so grabbing it never triggers `deselect()`.
- **WSL Plan9 HMR**: When editing `docs/` files over `\\wsl.localhost`, `touch` the modified file (or `docs/lib/source.ts` for `meta.json`/route moves) inside WSL so Next.js Turbopack picks up changes immediately.

## Operating Modes (Select Exactly One per Task)

| Mode | Trigger | Context to Load | Invariant / Boundary |
| :--- | :--- | :--- | :--- |
| **Mode 1: Network Diagrams** | Creating, importing, or editing network topologies | Load `.agents/skills/marrow-topology/SKILL.md` | Author in `input/`. Run `validate` & `snapshot`. **Do NOT read `packages/` source code.** |
| **Mode 2: Compiler & UI Coding** | Modifying Marrow packages, shell, or `@marrow/ui` | Read `DESIGN.md`, `.agents/skills/marrow-ui/SKILL.md`, `.agents/skills/shadcn/SKILL.md` (for UI), `contributing/packages.mdx` & `architecture.mdx` | Modify `packages/` or `docs/`. Run `npm run compile` & `vitest`. **Do NOT load `marrow-topology`.** |
| **Mode 3: Writing Docs / ADRs** | Writing technical docs, ADRs, or runbooks | Load `.agents/skills/technical-documentation/SKILL.md` | Follow Diátaxis framework standards. Use Nygard format for ADRs. |

## Quick Command Reference
Run inside WSL (`/home/rajkumarneupane/Projects/Marrow`). Flags require `--` separator (e.g., `npm run validate -- input/net.yaml --json`).

```bash
npm run validate <file> [--json]         # Schema, reference & geometry-lint verification (exit code 0 required)
npm run build <file> [--single] [-o X]   # Compile standalone HTML or multi-page site
npm run dev                              # Live hot-reloading diagram server (127.0.0.1:5200)
npm run dev -w @marrow/docs -- -H 127.0.0.1 # Docs & UI registry dev server (127.0.0.1:3000)
npm run snapshot <file> [-o X.png]       # Headless visual verification (Playwright Chromium)
npm run icons search <query...> [--json] # Search verified icon catalog (batch multi-query supported)
npm test                                 # Run full test suite (Vitest)
npm run compile                          # Rebuild TypeScript packages, runtime bundle & shadcn registry
```

## Skills & Updates: Verification, Authorization & Self-Healing
1. **Safe vs. Impacting Updates**: Apply non-breaking patches cleanly; if an update alters topology schemas, diagram YAML syntax, or compiler contracts, **stop and obtain explicit user authorization** first.
2. **Autonomous Self-Healing**: Automatically diagnose and fix minor syntax/key/test regressions via `npm run validate -- <file> --json` or `vitest` until 0 errors before reporting back.

## Non-Negotiable Invariants
1. **Validate Before Ready**: Zero errors on `validate` (diagrams) or `compile` + `vitest` (code) before claiming completion.
2. **Never Guess Icons**: Query `npm run icons search <keyword>` for topology icons; use `@phosphor-icons/react` for UI icons.
3. **Declare Meaning**: Topology structure (`tier`, `zone`, `ha_pair_with`) must be explicitly declared; layout is computed, never guessed from names.
4. **Never Hand-Edit Generated Artifacts**: Do not hand-edit `output/`, `dist/`, `docs/public/r/`, or `icon-packs/**/svg/`.
5. **No Unauthorized Git Operations**: Never run `git commit` or `git push` without an explicit user request.

