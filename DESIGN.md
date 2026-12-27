# Marrow Design System

> **Canonical Active Preset (`b4iTlAlqi`)**: Marrow's live UI and compiler chrome run on `shadcn/ui` preset **`b4iTlAlqi`** (`style: base-rhea`, `@base-ui/react`, `neutral` OKLCH surfaces `#ffffff`/`#0a0a0a` & `#171717`, `--radius: 0.45rem` / `rounded-2xl` `13px`, `Inter` + `JetBrains Mono`, `@phosphor-icons/react`, and a separate sibling `rounded-2xl` resizable/split right inspector card). Whenever token numbers below (from the initial `PersonalDesignSystem` baseline) differ from `b4iTlAlqi`, follow **`AGENTS.md` → Design System & Progressive UI Rules (`b4iTlAlqi`)** as the active source of truth.

Marrow's visual restraint and progressive disclosure principles derive from [`raiz-toff/PersonalDesignSystem`](https://github.com/raiz-toff/PersonalDesignSystem). Every surface in Marrow—compiled HTML diagrams (`@marrow/site`, `@marrow/visual`, `@marrow/runtime`), static PNG/SVG blueprints (`@marrow/render-svg`), and documentation components (`@marrow/ui`, `docs/`)—follows this specification so the product never drifts into noisy, generic UI.

## 1. Core Principles

1. **The Diagram Is the Hero; Chrome Recedes**
   - Keep surrounding chrome quiet, neutral, and border-light so topology structure, cable hierarchy, and status signals read in under two seconds.
2. **Progressive Disclosure (3-Data-Point Scan Limit)**
   - **Tier 1 (Scan — Canvas & Lists)**: Render at most **3 attributes** per item.
     - Canvas nodes show **icon + 1-line device name** (plus status dot or optional explicit `subtitle`). Never auto-dump management IPs, guest lists, or hardware specs onto canvas nodes.
     - Sidebar rows, VLAN filters, and `@marrow/ui` list rows show **primary name + 1 visual dot/badge + 1 right-aligned tabular metric/CIDR**.
   - **Tier 2 (Inspect — Detail Drawer & Modals)**: Defer interfaces, neighbor port mappings, custom fields, notes, and running configs to the right-hand inspector or About dialog.
   - **Tier 3 (Strip Keys & Duplicate Boxes)**: Never write `"Status: Up"`, `"Author: Name"`, or `"Devices: 16"` when `• Up`, `Name`, and `16 devices` communicate the same meaning with half the visual noise. Never render the same fields twice in badges and a fact box below.
3. **100% Automated Topology Compiler**
   - Marrow is a declarative YAML-to-diagram compiler—never a manual drag-and-drop canvas editor or browser playground. Controls in the shell exist solely for inspection, filtering, navigation, theme switching, and clean image export.

---

## 2. Neutral-First Surfaces & OKLCH Signal Palette

Never use blue-grey, slate, or navy surfaces (`#0b0f15`, `#0f172a`, `#1e293b`) behind text or diagram grids. All surfaces sit on warm stone (light) and pure zinc (dark).

### Surface & Ink Tokens (`@marrow/visual`)

| Token | Role | Light | Dark |
| :--- | :--- | :--- | :--- |
| `--bg-raise` / `--sidebar` | Outer spacious shell frame & sidebar gutter | `#efefec` | `#18181b` |
| `--bg` | Inset diagram stage & primary canvas surface | `#f8f8f6` | `#09090b` |
| `--panel` | Elevated cards, dialogs, menus, active tabs | `#ffffff` | `#141416` |
| `--line` | `1px` hairline structural borders | `#e2e2de` | `#27272a` |
| `--line-strong` | Active control outlines & emphasized strokes | `#cfcfc9` | `#3f3f46` |
| `--grid-dot` | Neutral stage alignment grid dot | `#e2e2de` | `#1f1f23` |
| `--ink` | Tier 1 primary text & device titles | `#09090b` | `#fafafa` |
| `--ink-dim` | Tier 2 secondary text, descriptions, ports | `#52525b` | `#a1a1aa` |
| `--ink-faint` | Tier 3 metadata, counts, section headings (WCAG `>= 4.5:1` light / `>= 3:1` dark) | `#63636b` | `#8e8e98` |
| `--sidebar-accent` | Hover & active row state layer (`6–8%` ink wash) | `rgb(9 9 11 / .06)` | `rgb(250 250 250 / .08)` |

### Semantic Signal Colours (7 OKLCH Families Only)

Use colour strictly as a small pre-attentive signal (`6–8px` dot, `1.5–3px` link stroke, or subtle `10–14%` status tint)—never as a full-card wash.

| Family | Dark Token | Light Token | Semantic Use in Marrow |
| :--- | :--- | :--- | :--- |
| **Glacier / Brand Aqua** | `#19A9B8` | `#0B7480` | Selection ring (`--ring`), active focus path (`--m-accent`), WAN / internet |
| **Night** | `#58a9e9` | `#0a71b1` | Trusted LAN / core compute VLANs & primary technical links |
| **Leaf** | `#4cbc64` | `#1f883d` | Operational `up` status (`--up`) & management VLANs |
| **Saffron** | `#f2af54` | `#b45309` | `degraded` warning (`--degraded`), PoE / UPS power links (`--power`), IoT VLANs |
| **Ember** | `#fc7145` | `#c93b2b` | `down` alert (`--down`), untrusted / DMZ / firewall perimeter VLANs |
| **Ink / Zinc** | `#71717a` | `#71717a` | `planned` / `unknown` status, default physical links, neutral zone frames |

---

## 3. Typography & Hierarchy

- **UI, Headings & Prose**: `Figtree`, `-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`, `system-ui`, `sans-serif`.
  - Sentence case everywhere. Never use tracked-out ALL-CAPS micro-headers on sidebar groups, table headers, or inspector labels (uppercase is reserved strictly for short `<= 4`-char protocol acronyms like `VLAN`, `LACP`, `BGP`, `OSPF`, `PNG`, `SVG` and diagram zone titles).
- **Technical Identifiers**: `JetBrains Mono`, `ui-monospace`, `SFMono-Regular`, `Menlo`, `monospace` with `font-variant-numeric: tabular-nums`.
  - Use monospace **only** for IP addresses, CIDRs, VLAN IDs, interface/port names (`Gi0/1`, `eth0`), device IDs, and CLI config blocks—never for device titles or UI labels.
- **Minimum Chrome Font Size**: `12px` across all application chrome, inspector tables, badges, and `@marrow/ui` components (only phone bottom-bar tab captions may drop to `11px`, and zoomed SVG canvas micro-chips to `9–10px` in world coordinates).
- **Reading Measure**: Cap prose descriptions and `about:` documentation blocks at `65ch` (`line-height: 1.6`).

---

## 4. Shape, Spacing, Motion & Banned Effects

- **Concentric 4-Step Radius Scale**:
  - `--radius-xl` (`20px`): Pop-out sibling left sidebar card (`.m-sidebar`), outer inset stage surface (`.m-main-column`), mobile bottom sheets, and large modals (`.m-about-box`).
  - `--radius-lg` (`12px`): Elevated cards, spotlight command palette, export/shortcuts dialogs, minimap, and `@marrow/ui` cards.
  - `--radius-sm` / `--radius` (`8px`): Buttons, sidebar navigation rows, VLAN filter rows, segmented tab bars, neighbor rows, and context menus.
  - `--radius-full` (`9999px`): Status dots (`6–8px`), theme toggle capsule, and count pills.
- **4px Spatial Grid**: Space elements using `4, 8, 12, 16, 24, 32px`. Use whitespace (`16–24px`) or a single `1px` `--line` hairline to separate sections instead of wrapping every group in its own `1px` bordered box.
- **Motion**: Crisp deceleration `cubic-bezier(0.22, 1, 0.36, 1)` (`150ms` micro-interactions, `250ms` panels/drawers). Honour `prefers-reduced-motion: reduce`.
- **Banned Visual Effects**:
  - No neon glows (`box-shadow: 0 0 6px var(--up)`).
  - No `text-shadow` or `filter: drop-shadow(...)` / `filter: blur(...)` on nodes or UI elements (`backdrop-filter: blur(6px)` is allowed strictly on modal/drawer backdrops and translucent mobile bars).
  - No heavy elevation shadows (`box-shadow` blur must stay `< 12px`).
  - No hover bounce (`transform: translateY(-1px)` on list rows or cards).

---

## 5. Spacious Shell Architecture (`@marrow/site`)

Marrow uses the Personal Design System **Spacious Frame Shell** (`D:\HUB\_hub\ui\src\shell\WorkspaceShell.tsx` + `design-system.css`), adapted across three responsive tiers so an interactive 2D pan/zoom topology stage feels effortless on desktop monitors, tablets, and one-handed phones.

### 5.1 Viewport Lock & Browser Gesture Isolation (`html`, `body`, `.m-stage`)

- **Viewport Meta**: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` so translucent mobile bars and sheets extend cleanly into hardware notch and home-indicator safe areas.
- **Dynamic Viewport Height**: Lock `html, body` to `width: 100%; height: 100%; height: 100dvh; overflow: hidden; overscroll-behavior: none;` (`100%` fallback followed by `100dvh`). Never rely on `100vh` on mobile browsers where dynamic URL bars clip bottom controls. Also sync `--vv-h` from `window.visualViewport.height` when open overlays (`.m-spotlight`) share screen space with a software keyboard.
- **Gesture Ownership**:
  - `.m-stage`, `.m-svg`, `.m-canvas`, `.m-minimap`: `touch-action: none; overscroll-behavior: none; user-select: none; -webkit-tap-highlight-color: transparent;` so 100% of single-finger pan, two-finger pinch-zoom, and touch double-tap (`1.6×` focal zoom) belong to Marrow's `PointerEvent` camera controller with zero browser pull-to-refresh or rubber-banding.
  - Inner scrollers (`.m-sidebar-inner`, `.m-inspector-body`, `.m-spotlight ul`, `.m-about-body`, `.m-doc`): `overscroll-behavior: contain; -webkit-overflow-scrolling: touch;` so scrolling an interface table or running config never chains into page bounce.

### 5.2 Tier 1 — Desktop Spacious Shell (`>= 1025px`)

1. **Outer Shell Gutter (`body` + `#marrow-chrome`)**:
   - Full-viewport `--bg-raise` frame (`padding: 0; border: 0; border-radius: 0; box-shadow: none; background: var(--bg-raise);`).
   - Keep `.m-backdrop` in DOM and `@media print` hide rules for page-contract compatibility, hidden visually on screen (`.m-backdrop { display: none; }`).
2. **Borderless Gutter Sidebar (`.m-sidebar`, `264px` open / `0px` `.is-collapsed`)**:
   - Sits directly on `--sidebar` (`--bg-raise` `#efefec` light / `#18181b` dark) with **zero `border-right` divider, zero box border, and zero card shadow** (`border: 0`, `background: var(--sidebar)`, `height: 100%`).
   - When `.m-sidebar.is-collapsed` is closed on desktop (`width: 0 !important; opacity: 0; pointer-events: none;`), `.m-sidebar-inner` holds `min-width: var(--sidebar-width)` so inner text never squishes or wraps during the `250ms` width collapse, and `.m-main-column` expands to `margin: 8px` on all four sides.
   - **Header (`.m-side-header`)**: Transparent gutter header with sentence-case `Figtree` `13px` semibold title (`Lab Overview`, `--ink`) paired with `12px` tabular stats (`--ink-dim`), and a mobile/tablet-only `×` close button (`sidebar.close`).
   - **Menubar (`.m-menubar`)**: `8px`-radius segmented `View / Export / Help` bar (`background: color-mix(in srgb, var(--ink) 4.5%, var(--sidebar))`, `border: 1px solid var(--sidebar-border)`, `padding: 3px`, `6px` inner button radius, `--panel` active pill with `1px` `--line` stroke and `--shadow-sm`).
   - **Navigation & VLAN Spotlight (`.m-side-row`, `.m-net-row`)**: `8px` radius, `32px` row height, sentence-case `Figtree` `13px` labels, right-aligned `JetBrains Mono` tabular counts/CIDRs (`12px`), and `--sidebar-accent` hover/active layers.
   - **Legend & Brand Footer**: Compact 2-column dot/line `Legend`, quiet `About` key-value rows, and a `1px solid var(--sidebar-border)` pinned `.m-side-foot`.
3. **Inset Rounded Stage Surface (`.m-main-column`)**:
   - Floats inside `#marrow-chrome` with `margin: 8px 8px 8px 0` (`margin: 8px` when `.m-sidebar.is-collapsed`), `height: calc(100% - 16px)`, `border-radius: 20px` (`--radius-xl`), `border: 1px solid var(--line)`, `background: var(--bg)`, `box-shadow: var(--shadow-sm)`, and `overflow: hidden`.
   - **Top Command Bar (`.m-command-bar`, `50px` height)**: Sits flush inside the top of `.m-main-column` on `background: var(--bg)` with `border-bottom: 1px solid var(--line)`. Houses a borderless ghost `32×32px` (`8px` radius) `sidebar.toggle` button, crisp brand mark, `/` breadcrumb trail, `8px`-radius `Search devices…` + `Ctrl K` trigger button, and `9999px` sun/moon theme capsule.
4. **Docked Right Detail Inspector (`.m-inspector`, `368px` width) & Clean Modals**:
   - Docks inside `.m-stage-body` along the right edge of `.m-main-column` (`background: var(--panel)`, `border-left: 1px solid var(--line)`). Because it is a flex sibling of `.m-stage-wrap` on `>= 768px`, `.m-controls` and `.m-minimap` shift left automatically and never collide with the inspector.
   - **Curated Inspector Anatomy**:
     - No duplicate `.m-drawer-foot` brand bar at the bottom of `.m-inspector`.
     - Sentence-case `Figtree` `14px` semibold `.m-inspector-title` (never monospace) + `12px` `--ink-dim` role/zone subtitle + ghost close button.
     - `8px`-radius segmented tabs (`Overview`, `Interfaces`, `Neighbors`, `Custom Fields`, `Config`, plus custom YAML tabs).
     - Single clean identity row: `40×40px` (`8px` radius) icon tile + dot status pill (`6–7px` solid dot with **zero** `0 0 6px` neon glow) + click-to-copy mono management IP chip + optional `Open page` link.
     - Unboxed hairline `.m-facts` rows (`border-bottom: 1px solid color-mix(in srgb, var(--line) 60%, transparent)`, sentence-case `12px` `--ink-dim` keys, `JetBrains Mono` technical values)—never repeat `Status`, `Role`, `Tier`, or `Zone` in both top badges and `<dl class="m-facts">` below.
     - Borderless hairline `.m-inspector-section` accordions (no nested grey boxes-in-boxes) and flat neighbor buttons with zero `translateY(-1px)` hover bounce.
   - **Curated About Dialog (`.m-about-dialog`)**:
     - `20px` outer radius (`.m-about-box`), `rgb(0 0 0 / .36)` backdrop with `backdrop-filter: blur(6px)`, `.m-about-watermark { display: none; }` in CSS (keeping the SVG markup in DOM for `chrome.test.ts`), `65ch` prose measure, stripped `"Author:"`/`"Devices:"` bold-key pill clutter (render clean muted metadata tokens such as `16 devices · 21 links · 4 zones`, `Rev 2.1`, author, date), and a quiet one-line hint instead of a dashed accent callout box.

### 5.3 Tier 2 — Tablet Split & Slide-Over Shell (`768px – 1024px`)

- **Spacious Inset Stage**: Preserves the `--bg-raise` outer shell frame and `20px`-radius `.m-main-column` with uniform `margin: 8px` on all four sides (`height: calc(100% - 16px)`), keeping the `50px` `.m-command-bar`, `.m-minimap` (with always-visible `.m-mini-toggle`), and `.m-controls`.
- **Slide-Over Sidebar Drawer**: `.m-sidebar` starts closed at boot (`window.innerWidth <= 1024` ignores desktop `localStorage` open state) so the topology gets the full tablet width. Opening `sidebar.toggle` slides `.m-sidebar` (`top: 0; bottom: 0; left: 0; width: 288px; max-width: 85vw; border-radius: 0 20px 20px 0; background: var(--panel); border-right: 1px solid var(--line); box-shadow: var(--shadow);`) over `.m-sidebar-backdrop` (`rgb(0 0 0 / .36)`, `backdrop-filter: blur(6px)`).
- **Split-Screen Docked Inspector**: `.m-inspector` remains docked on the right inside `.m-stage-body` at a slightly narrower `340px` (`max-width: 44vw`), allowing side-by-side canvas panning and port inspection on iPad/tablets.
- **Coarse-Pointer Touch Targets**: Under `@media (max-width: 767px), (pointer: coarse)`, `.m-controls .m-btn`, `.m-inspector-close`, and `.m-sidebar-close` expand to `44×44px` (`min-width: 44px; min-height: 44px; --ctl-w: 54px`).

### 5.4 Tier 3 — Phone Personal Design System Spacious Shell (`< 768px`)

On phone viewports (`@media (max-width: 767px)`), Marrow mirrors `WorkspaceShell.tsx` (`#mobile-subnav` + `#shell-surface`)—retiring any bottom tab bar or gradient strip in favour of a clean `52px` `--bg-raise` top header bar above an inset `20px`-radius stage card:

1. **Outer Mobile Column Shell (`body` + `#marrow-chrome`, `100dvh`)**:
   - `#marrow-chrome` runs `flex-direction: column; background: var(--bg-raise);` (`#efefec` light / `#18181b` dark), hiding `.m-command-bar`, `.m-controls`, and `.m-minimap` (`display: none !important`).
2. **Top Mobile Header Bar on `--bg-raise` (`.m-mobile-bar`, `--mobile-nav-height: 52px`)**:
   - Sits directly on the `--bg-raise` outer shell frame at the top (`height: calc(var(--mobile-nav-height) + env(safe-area-inset-top, 0px)); padding: env(safe-area-inset-top, 0px) max(10px, env(safe-area-inset-right, 0px)) 0 max(14px, env(safe-area-inset-left, 0px)); background: var(--bg-raise);`).
   - **Left (`.m-mobile-left`)**: Compact `16px` brand/fibre mark (`.m-mobile-brand`) + `Figtree` `14px` semibold single-line ellipsis **Diagram Title** button (`mobile.title`), which opens `about.dialog` on tap.
   - **Right (`.m-mobile-actions`)**: Clean `36×36px` (`8px` radius, `hover` & `aria-expanded="true"` on `var(--sidebar-accent)`) ghost `18px`-icon buttons:
     1. `Search` (`mobile.search` → toggles `spotlight.root`)
     2. `Fit` (`mobile.fit` → `camera.fit(true)`, stage pages only)
     3. `Menu` (`mobile.menu`, `⋯` ellipsis → toggles the combined View / Theme / Labels / Ports / Motion / Export / Help popover anchored cleanly below the button at `top: r.bottom + 6`, clamped inside the viewport)
     4. `Sidebar Toggle` (`mobile.pages`, `panelLeft` → toggles the mobile pop-out sidebar drawer)
3. **Inset `20px`-Radius Mobile Stage Card (`.m-main-column` on `< 768px`)**:
   - Framed inside `#marrow-chrome` directly below the `52px` header bar with **`8px` horizontal and bottom `--bg-raise` margins**: `margin: 0 8px max(8px, env(safe-area-inset-bottom, 0px)) 8px; flex: 1 1 0; min-height: 0; height: auto; border-radius: 20px; border: 1px solid var(--line); background: var(--bg); box-shadow: var(--shadow-sm); overflow: hidden;`.
   - Stage pages place the quiet `10px` `.m-wm-attr` attribution mark at `left: 14px; bottom: 10px;` inside the card; inventory/document pages scroll `.m-doc` cleanly inside the same `20px`-radius surface card.
4. **Right-Edge Full-Height Mobile Sidebar Sheet (`.m-sidebar` on `< 768px`, matching `#shell-sidebar-mobile` in `WorkspaceShell.tsx`)**:
   - Slides in from the **right edge** (`top: 0; bottom: 0; right: 0; left: auto; width: 85%; max-width: 380px; border-radius: 0; border-left: 1px solid var(--line); background: var(--bg); box-shadow: var(--shadow); transform: translateX(100%) -> translateX(0); z-index: 60;`) over `.m-sidebar-backdrop` (`rgb(0 0 0 / .18)` light / `rgb(0 0 0 / .34)` dark + `backdrop-filter: blur(6px)`).
   - Header (`52px`, borderless) carries `Lab Overview` on the left and the `PanelLeft` toggle icon (`sidebar.close`) on the top-right directly aligned with `.m-mobile-bar`'s top-right `PanelLeft` trigger, followed by the compact `8px`-radius page switcher pill, `View / Export / Help` menubar, `36px` touch rows (`active-tint` highlight + pill count badges), and `1px` `border-top` pinned footer.
5. **Keyboard-Safe Mobile Spotlight & Popovers**:
   - `.m-spotlight input` and `.m-inv-filter` use `font-size: 16px` on `< 768px` so iOS Safari never triggers viewport auto-zoom on focus.
   - `.m-spotlight` anchors near the top (`padding-top: calc(env(safe-area-inset-top, 0px) + 12px)`) and caps its results list (`max-height: min(44dvh, calc(var(--vv-h, 100dvh) - 180px))`) so items stay reachable above the virtual keyboard.
   - `.m-ctxmenu` / `.m-menupop` use `border-radius: 12px` (`--radius-lg`) and `box-shadow: var(--shadow)` (strictly `< 12px` blur) with `40–44px` touch rows.

---

## 6. Mobile Bottom-Sheet Physics & Camera Engine Integration (`@marrow/runtime`)

An interactive diagram bottom sheet behaves like **Apple Maps / Google Maps**, not a blocking modal or a layout-shrinking flex row:

### 6.1 Non-Modal Overlay Sheet Architecture (Zero Stage Reflow)

- On `< 768px`, `.m-inspector` floats **over** the bottom of the constant-size stage (`position: fixed; left: 0; right: 0; bottom: 0; z-index: 59;`, leaving `.m-stage-wrap` at a constant `100% × 100%`), with `background: var(--panel); border-top: 1px solid var(--line); border-radius: 20px 20px 0 0; box-shadow: var(--shadow); padding-bottom: env(safe-area-inset-bottom, 0px);`.
- **Why Overlay Instead of Flex-Column Shrinking**: Keeping `.m-stage` at constant dimensions prevents Canvas 2D Retina bitmap reallocation/flicker during drags, stops `ResizeObserver` from cancelling `camera.flyTo()` mid-flight, and lets diagram grid/links render cleanly behind the sheet's `20px` top corners.
- **Three Detents (`ATTR.sheet` and `ATTR.sheetSnap` Always Synchronized)**:
  - Always write **both** `data-sheet` and `data-sheet-snap` via a single helper so initial markup (`data-sheet-snap="half"`) never conflicts with runtime transitions:
  - `closed` (`[hidden]`, `closed`): `display: none !important;`
  - `peek`: `height: calc(92px + env(safe-area-inset-bottom, 0px)); overflow: hidden;` — Exposes drag handle + `.m-inspector-head` (device name, role/zone subtitle, `44×44px` close button) while leaving `~85%` of the diagram open.
  - `half` (default when tapping a device or link): `height: min(46dvh, 420px);` (`46vh` fallback) — Shows header, tabs, identity row, and primary Overview/Neighbors rows while framing the selected node in the upper `54%` of the screen.
  - `full` (auto-promoted when selecting `Interfaces` or `Config` on `< 768px`, or swiping up): `height: calc(100dvh - var(--mobile-nav-height, 52px) - env(safe-area-inset-top, 0px) - 12px); max-height: 86dvh;` — Leaves the `52px` top mobile header + `12px` stage sliver visible for spatial context while maximizing table/config reading height.

### 6.2 1:1 Touch Drag, Velocity Snapping & Inner-Scroll Handoff

- **Generous Drag Affordance**: `.m-sheet-drag-handle` renders a `36×4px` `--line-strong` pill inside a `24px`-tall full-width touch zone (`touch-action: none`). Drag gestures may start on `.m-sheet-drag-handle`, on `.m-inspector-head` (excluding `.m-inspector-close`), anywhere on the sheet while in `peek`, or via scroll-boundary handoff from `.m-inspector-body` when `body.scrollTop <= 0` and the finger pulls downward (`dy > 0`).
- **Live Tracking & Rubber-Banding**: Once vertical movement exceeds `6px`, add `.is-dragging` (`transition: none !important`) and update inline `panel.style.height` 1:1 with finger position (`startH - dy`), applying `0.2×` dampened rubber-band resistance above `full` height and smooth pull-down below `peek`.
- **Release Decider (`pointerup` / `pointercancel`)**:
  - **Handle Tap (`|dy| < 8px`)**: Cycles `peek` → `half` → `full` → `half`.
  - **Fast Fling (`|vy| > 0.45 px/ms`)**: Advances in fling direction (`peek` ↔ `half` ↔ `full`, or `peek` downward → `deselect(ctx)`).
  - **Slow Release**: Snaps to the nearest detent (`[dismiss (< 0.55 * peekH), peek, half, full]`), clears inline height + `.is-dragging`, and animates via `transition: height 250ms cubic-bezier(0.22, 1, 0.36, 1)`.

### 6.3 Camera `ViewportInsets` & Recentering Choreography

- **Transition-Safe `ViewportInsets`**:
  - `Camera.visibleArea()` subtracts `{ top, right, bottom, left }` insets from the stage rect:
    - Phone shell frame (`< 768px`): Because `.m-mobile-bar` (`52px`) sits *above* `.m-main-column` on `--bg-raise` and there is *no bottom tab bar*, `insets()` has `0px` top/bottom chrome overlap when `.m-inspector` is closed (`camera.fit()` frames the topology across 100% of the `20px`-radius stage card).
    - Desktop/tablet docked inspector: sits beside `.m-stage-wrap` in flex row (or contributes `insets.right` if overlapping in `minimal` mode); corner HUD (`.m-controls` + `.m-minimap`) reserves whichever of `right` or `bottom` preserves larger `fit` scale.
    - Phone overlay sheet (`window.innerWidth < 768 && !inspector.hidden && snap !== 'closed'`): because `camera.flyTo()` / `camera.reCenter()` reads `insets()` synchronously at `t = 0` before a `250ms` CSS height transition settles, compute the sheet's overlap against the `20px`-radius stage card's bottom edge deterministically from `snap` (`peek` → `92`, `half` → `Math.min(Math.round(vpH * 0.46), 420)`, `full` → capped at `half` so tab switches to `Config`/`Interfaces` never crush camera zoom; `overlap = Math.max(0, sheetH - (vpH - stageRect.bottom))`), taking `Math.max(insets.bottom, overlap)`.
- **Camera Choreography Rules**:
  1. **Select Node / Link**: Opens sheet at `half` (if closed or previously `full` when picking a new canvas node) and runs `camera.flyTo(box)` (`520ms` cubic ease-out), centering the node cleanly in the unobstructed upper viewport above the sheet.
  2. **Snap Between `peek` and `half`**: Runs `camera.reCenter(box, true)` (`280ms`), smoothly shifting the focal node to the new unobstructed vertical center **without overriding the user's current zoom level `k`**.
  3. **Expand to `full`**: Keeps camera stationary while reading dense tables/configs. If the user pans the exposed canvas sliver behind a `full` sheet on `< 768px`, auto-collapse the sheet to `peek` so the map opens up immediately.
  4. **Dismiss (`deselect`)**: Closes the sheet without yanking the user's zoom back to `fit`, so inspecting neighboring switches in a zoomed-in rack stays fluid (one tap on `Fit` in `.m-mobile-bar` resets the whole view anytime).
  5. **Reduced Motion**: `Camera.animateTo()` checks `matchMedia('(prefers-reduced-motion: reduce)').matches` and applies target transforms instantaneously when enabled.

### 6.4 Non-Negotiable Page & Test Contract Invariants

When updating `@marrow/site` or `@marrow/runtime`, preserve every tested contract in `chrome.test.ts`, `tokens.test.ts`, `boot.test.ts`, `boot-narrow.test.ts`, `boot-kiosk.test.ts`, and `hooks-guard.test.ts`:
- Never pass raw `.m-*` or `[data-*]` literals to `querySelector` / `closest` in `packages/runtime/src/client/*.ts` outside the `RUNTIME_OWNED` allowlist (`hooks-guard.test.ts`).
- Keep exact media query headers `@media (max-width: 767px) {` and `@media (max-width: 767px), (pointer: coarse) {`, exact single-line `.m-controls { display: none !important; }` inside `@media (max-width: 767px)`, `--mobile-nav-height: 52px`, `.m-mobile-btn` (`36×36px`, `8px` radius), `.m-main-column` (`20px` radius, `0 8px` margins on `< 768px`), and keep the exact comment boundaries `/* phone-only chrome` … `/* ── Tablet` around `.m-mobile-bar, .m-side-picker, .m-wm-attr { display: none; }` (`tokens.test.ts` & `boot-narrow.test.ts`).
- Keep `.m-backdrop` and `.m-about-watermark` (`<svg class="m-fibre" ... aria-label="Marrow">`) in HTML markup and `@media print` hide rules while hiding them visually via CSS (`chrome.test.ts` & `tokens.test.ts`).
