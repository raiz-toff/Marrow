/**
 * The complete stylesheet for generated pages: two first-class themes
 * (dark "ops" default, light "print/doc"), Personal Design System Spacious
 * Frame Shell, entrance choreography, focus/selection states, curated chrome
 * (command bar, pop-out 20px sibling sidebar card, inspector, spotlight, minimap, controls,
 * mobile translucent bars & overlay bottom sheet), LOD bands, reduced-motion
 * support, and print styles. Inlined into every output file — no external
 * requests, ever.
 *
 * Design system: raiz-toff/PersonalDesignSystem — warm stone light & pure zinc
 * dark neutrals, zero navy/blue-slate chrome, 4-step concentric radius scale
 * (20 -> 12 -> 8 -> full), Figtree UI prose + JetBrains Mono technical IDs,
 * zero neon/drop-shadow/heavy-blur/bounce. The diagram is the hero; chrome recedes.
 */
import { themeVars, visualCss } from '@marrow/visual';
import { generateThemeCss, mergeTheme, type ThemeConfig } from './tokens.js';

export function buildStylesheet(config?: ThemeConfig): string {
  // paper is white: print uses the light palette whatever the screen theme
  const light = themeVars(mergeTheme('light', config))
    .map(([k, v]) => `    ${k}: ${v};`)
    .join('\n');
  return `${generateThemeCss(config)}
@media print {
  :root, :root[data-theme] {
${light}
  }
}

${BASE_CSS}`;
}

const BASE_CSS = `
* { box-sizing: border-box; margin: 0; }
[hidden] { display: none !important; }
html, body {
  width: 100%;
  height: 100%;
  height: 100dvh;
  overflow: hidden;
  overscroll-behavior: none;
}
body {
  background: var(--bg-raise);
  color: var(--ink);
  font: 400 14px/1.45 var(--font-sans);
  overflow: hidden;
  overscroll-behavior: none;
  display: flex;
  padding: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  box-sizing: border-box;
  user-select: none;
  -webkit-user-select: none;
  position: relative;
  transition: background 150ms var(--ease-out);
}
:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
button:focus-visible, input:focus-visible, select:focus-visible, a:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
  box-shadow: none;
}

/* Kbd shortcut chip (base-rhea: h-5 min-w-5 rounded-lg bg-muted border-0) */
kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 20px;
  min-width: 20px;
  padding: 0 5px;
  border-radius: var(--radius);
  background: var(--muted);
  border: 0;
  color: var(--ink-dim);
  font: 500 11.5px/1 var(--font-sans);
}

/* Thin themed scrollbars */
* { scrollbar-width: thin; scrollbar-color: var(--line-strong) transparent; }

/* ── Marrow Base-Rhea (shadcn preset b4iTlAlqi) Shell Tokens ── */
:root {
  --font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --shell-padding: 0px;
  --card-radius: 13px;
  --radius-sm: 6px;
  --radius: 7.2px;
  --radius-md: 7.2px;
  --radius-lg: 10px;
  --radius-xl: 13px;
  --radius-full: 9999px;
  --muted: color-mix(in srgb, var(--ink) 7%, var(--panel));
  --topbar-height: 48px;
  --statusbar-height: 28px;
  --inspector-w: 340px;
  --sidebar-w: 256px;
  --sidebar-width: 256px;
  --mobile-nav-height: 52px;
  --frame-top: 48px;
  --frame-x: 20px;
  --frame-bottom: 20px;
  --frame-left: 20px;
  /* outer width of the zoom-controls stack; the minimap and watermark keep clear of it */
  --ctl-w: 38px;
}
:root[data-theme="light"] {
  --muted: color-mix(in srgb, var(--ink) 5%, var(--bg));
}

/* Outer Spacious Shell Gutter Frame */
#marrow-chrome {
  flex: 1;
  min-width: 0;
  width: 100%;
  height: 100%;
  background: var(--bg-raise);
  padding: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  display: flex;
  flex-direction: row;
  overflow: hidden;
  position: relative;
  box-sizing: border-box;
}

/* Inset Rounded Stage Surface */
.m-main-column {
  flex: 1;
  min-width: 0;
  margin: 8px 8px 8px 0;
  height: calc(100% - 16px);
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  transition: margin 250ms var(--ease-out);
}
.m-sidebar.is-collapsed ~ .m-main-column {
  margin: 8px;
}

/* Stage Body: Flex row containing stage canvas wrapper and docked right inspector */
.m-stage-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: row;
  position: relative;
  overflow: hidden;
}

/* Stage Wrap: Houses the canvas viewport, watermark, controls, minimap */
.m-stage-wrap {
  flex: 1;
  min-width: 0;
  height: 100%;
  position: relative;
  overflow: hidden;
}

/* Interactive Topology Stage Canvas */
.m-stage {
  width: 100%;
  height: 100%;
  position: relative;
  cursor: grab;
  background: var(--bg);
  border: none;
  border-radius: 0;
  box-shadow: none;
  overflow: hidden;
  touch-action: none;
  overscroll-behavior: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.m-stage.m-grabbing { cursor: grabbing; }
.m-svg {
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
  overscroll-behavior: none;
  -webkit-tap-highlight-color: transparent;
}
.m-canvas {
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
  overscroll-behavior: none;
  -webkit-tap-highlight-color: transparent;
}
.m-sprite { position: absolute; width: 0; height: 0; overflow: hidden; }
.m-grid-dot { fill: var(--grid-dot); }
.m-grid { pointer-events: none; }

/* ── zones ── */
.m-zone-panel {
  fill: color-mix(in srgb, var(--m-zone-accent, var(--zone)) 8%, transparent);
  stroke: color-mix(in srgb, var(--m-zone-accent, var(--zone)) 38%, transparent);
  stroke-width: 1.2;
}
.m-zone-label {
  fill: color-mix(in srgb, var(--m-zone-accent, var(--zone)) 88%, var(--ink));
  font-size: 12px;
  font-weight: 600;
  letter-spacing: .08em;
  paint-order: stroke;
  stroke: var(--bg);
  stroke-width: 3.5px;
  stroke-linejoin: round;
}

/* ── the visual language: edges, nodes, chips, state rules — generated by
      @marrow/visual from the same rule list the canvas tier folds ── */
${visualCss()}

/* focus mode: zones recede too */
.m-zone, .m-zone-titles { transition: opacity 250ms var(--ease-out); }
.focus-mode .m-zone { opacity: .35; }

/* ── entrance choreography ── */
.m-enter-zone { animation: mZoneIn .4s var(--ease-out) both; }
.m-enter-node {
  animation: mNodeIn .38s var(--ease-out) both;
  animation-delay: var(--d, 0s);
  transform-box: fill-box;
  transform-origin: center;
}
@keyframes mZoneIn { from { opacity: 0; } }
@keyframes mNodeIn { from { opacity: 0; transform: scale(.97) translateY(3px); } }
.settled .m-enter-zone, .settled .m-enter-node { animation: none; }

/* ── unified top command bar: 48px flush inside .m-main-column (base-rhea) ── */
.m-command-bar {
  height: var(--topbar-height);
  background: var(--bg);
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  gap: 12px;
  z-index: 20;
  flex-shrink: 0;
}
.m-header-left, .m-header-right {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.m-brand-mark {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 13.5px;
  letter-spacing: -.01em;
  color: var(--ink);
  flex-shrink: 0;
}
.m-header-sep {
  color: var(--ink-faint);
  font-size: 13px;
  font-weight: 400;
  margin: 0 2px;
  user-select: none;
  flex-shrink: 0;
}
.m-icon-btn {
  background: transparent;
  border: 1px solid var(--line);
  color: var(--ink-dim);
  height: 28px;
  padding: 0 10px;
  border-radius: var(--radius-xl);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font: 500 13px/1 var(--font-sans);
  cursor: pointer;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out), border-color 150ms var(--ease-out);
  flex-shrink: 0;
}
.m-icon-btn:hover {
  background: var(--muted);
  color: var(--ink);
}
/* Borderless ghost sidebar toggle (base-rhea Button variant="ghost" size="icon-sm": size-7 rounded-2xl) */
.m-sidebar-btn {
  width: 28px;
  height: 28px;
  padding: 0;
  border-color: transparent;
}
.m-sidebar-btn:hover {
  background: var(--muted);
  color: var(--ink);
  border-color: transparent;
}
/* Outline search trigger (base-rhea Button variant="outline" size="sm": h-7 rounded-2xl) */
.m-search-btn.m-desk-only {
  background: transparent;
  border-color: var(--line);
  padding: 0 8px 0 10px;
  font-weight: 400;
  color: var(--ink-dim);
}
html:not([data-theme="dark"]) .m-search-btn.m-desk-only {
  background: var(--bg);
}
.m-search-btn.m-desk-only kbd {
  background: var(--muted);
  margin-left: 4px;
}
.m-search-btn.m-desk-only:hover {
  background: var(--muted);
  color: var(--ink);
}
.m-theme-btn {
  width: 28px;
  height: 28px;
  padding: 0;
}
.m-mob-only { display: none !important; }

/* ── single ghost icon theme button (base-rhea Button variant="ghost" size="icon-sm") ── */
.m-theme-pill, .m-theme-btn.m-desk-only {
  width: 28px !important;
  height: 28px !important;
  padding: 0 !important;
  border-radius: var(--radius-xl) !important;
  background: transparent;
  border: 1px solid transparent;
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  gap: 0;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
}
.m-theme-pill:hover, .m-theme-btn.m-desk-only:hover {
  background: var(--muted);
  border-color: transparent;
}
.m-theme-opt {
  width: 100%;
  height: 100%;
  border-radius: var(--radius-xl);
  display: grid;
  place-items: center;
  color: var(--ink-dim);
  transition: color 150ms var(--ease-out);
  flex-shrink: 0;
}
.m-theme-opt svg { width: 15px; height: 15px; display: block; }

/* In light mode, show the moon option (clicking switches to dark) */
html:not([data-theme="dark"]) .m-theme-sun {
  display: none;
}
html:not([data-theme="dark"]) .m-theme-moon {
  display: grid;
  background: transparent;
  color: var(--ink-dim);
}
html:not([data-theme="dark"]) .m-theme-pill:hover .m-theme-moon,
html:not([data-theme="dark"]) .m-theme-btn.m-desk-only:hover .m-theme-moon {
  color: var(--ink);
}

/* In dark mode, show the sun option (clicking switches to light) */
html[data-theme="dark"] .m-theme-moon {
  display: none;
}
html[data-theme="dark"] .m-theme-sun {
  display: grid;
  background: transparent;
  color: var(--ink-dim);
}
html[data-theme="dark"] .m-theme-pill:hover .m-theme-sun,
html[data-theme="dark"] .m-theme-btn.m-desk-only:hover .m-theme-sun {
  color: var(--ink);
}

/* ── breadcrumbs ── */
.m-breadcrumbs {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 400;
  white-space: nowrap;
  min-width: 0;
  overflow: hidden;
}
.m-breadcrumbs a {
  color: var(--ink-dim);
  text-decoration: none;
  transition: color 150ms var(--ease-out);
  font-weight: 500;
}
.m-breadcrumbs a:hover { color: var(--ink); }
.m-breadcrumbs .m-crumb-here {
  color: var(--ink);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.m-breadcrumbs .m-crumb-sep {
  display: grid;
  place-items: center;
  color: var(--ink-faint);
}
.m-crumb-sep svg { width: 14px; height: 14px; }

/* ── watermark: sits inside the viewport, clipped at its edges ── */
.m-watermark {
  position: absolute;
  left: 16px;
  bottom: 16px;
  z-index: 4;
  pointer-events: none;
  user-select: none;
  line-height: .88;
  max-width: calc(100% - 44px - var(--ctl-w));
  overflow: hidden;
}
.m-watermark span {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: clamp(40px, 7.5vw, 108px);
  font-weight: 700;
  letter-spacing: -.02em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--ink) 4%, transparent);
}
.m-watermark small {
  display: block;
  margin: 8px 0 6px 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: .04em;
  color: color-mix(in srgb, var(--ink) 14%, transparent);
}
.m-watermark[data-mode="off"] { display: none; }
.m-watermark[data-mode="subtle"] span {
  color: color-mix(in srgb, var(--ink) 2%, transparent);
}
.m-watermark[data-mode="minimal"],
.m-watermark[data-mode="blueprint"] {
  bottom: 12px;
  line-height: 1.4;
}
.m-watermark[data-mode="minimal"] span,
.m-watermark[data-mode="blueprint"] span {
  display: inline-block;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: .04em;
  font-family: var(--font-mono);
  color: color-mix(in srgb, var(--ink) 26%, transparent);
}
.m-watermark[data-mode="minimal"] small,
.m-watermark[data-mode="blueprint"] small {
  display: inline-block;
  margin: 0 0 0 8px;
  font-size: 12px;
  font-weight: 400;
  letter-spacing: .02em;
  font-family: var(--font-mono);
  color: color-mix(in srgb, var(--ink) 18%, transparent);
}
.m-watermark[data-font="mono"] span,
.m-watermark[data-font="mono"] small {
  font-family: var(--font-mono);
}
.m-watermark[data-casing="sentence"] span,
.m-watermark[data-casing="sentence"] small {
  text-transform: capitalize;
}
.m-watermark[data-casing="as-is"] span,
.m-watermark[data-casing="as-is"] small {
  text-transform: none;
}

/* ── backdrop: kept in DOM for brand/print contracts, visually hidden in Spacious Shell ── */
.m-backdrop { display: none; }
.m-backdrop-text { display: none; }
.m-backdrop-note { display: none; }

/* ── borderless gutter sidebar (264px desktop on --sidebar / --bg-raise) ── */
.m-sidebar {
  width: var(--sidebar-width);
  height: 100%;
  background: var(--sidebar);
  border: 0;
  display: flex;
  flex-direction: column;
  z-index: 25;
  flex-shrink: 0;
  position: relative;
  overflow: hidden;
  transition: width 250ms var(--ease-out), opacity 150ms var(--ease-out);
}
.m-sidebar.is-collapsed {
  width: 0 !important;
  border: 0 !important;
  opacity: 0;
  pointer-events: none;
}
.m-sidebar.open {
  width: var(--sidebar-width) !important;
  opacity: 1;
  pointer-events: auto;
}
.m-sidebar-inner {
  min-width: var(--sidebar-width);
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  background: transparent;
  color: var(--sidebar-fg);
  border: 0;
  display: flex;
  flex-direction: column;
}
.m-sidebar-inner section {
  padding: 8px 12px;
}
.m-side-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 8px;
  background: transparent;
  border: 0;
  gap: 10px;
  flex-shrink: 0;
}
.m-side-id {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.m-side-id strong, .m-side-title {
  display: block;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -.01em;
  text-transform: none;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.m-side-id small, .m-side-stats {
  display: block;
  font-size: 12px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  color: var(--ink-dim);
  line-height: 1.4;
}
.m-sidebar-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  background: transparent;
  border: 1px solid transparent;
  color: var(--ink-dim);
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  margin-left: auto;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
}
.m-sidebar-close:hover {
  background: var(--sidebar-accent);
  color: var(--ink);
}

/* Official shadcn base-rhea Menubar (flex h-8 items-center rounded-2xl border bg-background p-[3px]) */
.m-menubar {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 32px;
  margin: 4px 12px 8px;
  padding: 3px;
  background: var(--bg);
  border: 1px solid var(--sidebar-border);
  border-radius: var(--radius-xl);
  flex-shrink: 0;
}
.m-menubar button {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 100%;
  background: transparent;
  border: 0;
  outline: none;
  color: var(--ink);
  font: 500 13px/1 var(--font-sans);
  padding: 0 10px;
  border-radius: var(--radius-xl);
  cursor: pointer;
  white-space: nowrap;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
  user-select: none;
}
.m-menubar button:hover,
.m-menubar button.active,
.m-menubar button.is-active,
.m-menubar button.open,
.m-menubar button[aria-expanded="true"] {
  background: var(--muted);
  color: var(--ink);
  font-weight: 500;
  box-shadow: none;
}

/* Sidebar section headings: sentence case, 12px, zero tracking/uppercase */
.m-sidebar h4 {
  display: flex;
  align-items: center;
  height: 32px;
  padding: 0 8px;
  margin: 0;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
  color: var(--ink-faint);
}
.m-field {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin: 0 8px 8px;
  font-size: 13px;
}
.m-field > span { color: var(--ink-dim); }
.m-seg {
  display: inline-flex;
  align-items: center;
  height: 30px;
  gap: 2px;
  padding: 3px;
  background: var(--muted);
  border: 0;
  border-radius: var(--radius-xl);
}
.m-seg button {
  height: 100%;
  border: 1px solid transparent;
  background: none;
  color: var(--ink-dim);
  font: 500 12.5px/1 var(--font-sans);
  padding: 0 10px;
  border-radius: var(--radius-xl);
  cursor: pointer;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out), border-color 150ms var(--ease-out);
}
.m-seg button:hover { color: var(--ink); }
.m-seg button.active {
  background: var(--bg);
  color: var(--ink);
  font-weight: 500;
  box-shadow: var(--shadow-sm);
}
html[data-theme="dark"] .m-seg button.active {
  background: color-mix(in srgb, var(--ink) 7%, var(--muted));
  border-color: color-mix(in srgb, var(--ink) 14%, transparent);
  box-shadow: none;
}

/* Compact dot & line legend */
.m-legend {
  list-style: none;
  padding: 2px 8px 4px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px 10px;
  font-size: 12px;
  color: var(--ink-dim);
}
.m-legend li {
  display: flex;
  align-items: center;
  gap: 7px;
}
.m-legend li:nth-last-child(-n+2) { grid-column: span 2; }
.m-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
  flex: none;
}
.m-line {
  width: 16px;
  border-top: 2px solid var(--edge);
  display: inline-block;
  flex: none;
}
.m-line-dash { border-top-style: dashed; }

/* Navigation rows: base-rhea rounded-lg (7.2px), subtle neutral menuAccent */
.m-side-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.m-side-row {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  color: var(--ink-dim);
  text-decoration: none;
  font: 400 13.5px/1.25 var(--font-sans);
  padding: 0 8px;
  border-radius: var(--radius);
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
}
.m-side-row i {
  display: grid;
  place-items: center;
  color: var(--ink-faint);
  flex: none;
}
.m-side-row span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.m-side-row em {
  margin-left: auto;
  font: 400 12px/1 var(--font-mono);
  font-style: normal;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
}
a.m-side-row:hover {
  background: var(--muted);
  color: var(--ink);
}
a.m-side-row.active {
  background: var(--muted);
  color: var(--ink);
  font-weight: 500;
}
a.m-side-row.active i { color: var(--ink); }
a.m-side-row.active em { color: var(--ink-dim); }

.m-side-group-head {
  width: 100%;
  background: none;
  border: 0;
  cursor: pointer;
}
.m-side-group-head:hover {
  background: var(--sidebar-accent);
  color: var(--ink);
}
.m-side-group-head .m-chev {
  flex: none;
  display: grid;
  place-items: center;
  margin-left: 2px;
  color: var(--ink-faint);
  rotate: 90deg;
  transition: rotate 200ms var(--ease-out);
}
.m-side-group.collapsed .m-side-group-head .m-chev { rotate: 0deg; }
.m-side-sub {
  margin-left: 14px;
  border-left: 1px solid var(--line);
  padding-left: 6px;
}
.m-side-group.collapsed .m-side-sub { display: none; }
.m-side-static {
  cursor: default;
  height: 28px;
}
.m-side-static span {
  color: var(--ink-dim);
  font-size: 12px;
}
.m-side-static em {
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 12px;
}

/* Pinned 1px border-top brand footer */
.m-side-foot {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  flex: none;
  border-top: 1px solid var(--line);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
  color: var(--ink-faint);
}
.m-side-foot svg { flex: none; width: 14px; height: 14px; }
.m-side-foot svg.m-fibre { width: auto; height: 16px; }

/* Company brand links & logos */
.m-brand-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
  font: inherit;
}
.m-brand-link:hover {
  color: var(--ink);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.m-brand-gh {
  margin-left: auto;
  flex: none;
  display: inline-flex;
  color: inherit;
  opacity: .75;
  transition: opacity 150ms var(--ease-out), color 150ms var(--ease-out);
}
.m-brand-gh:hover { opacity: 1; color: var(--ink); }
.m-brand-gh svg { width: 14px; height: 14px; }
.m-brand-logo { display: inline-flex; align-items: center; flex: none; }
.m-brand-logo svg, .m-brand-logo img { display: block; width: auto; object-fit: contain; }
.m-brand-mark .m-brand-logo svg, .m-brand-mark .m-brand-logo img {
  height: 18px;
  max-width: 120px;
}
.m-side-foot .m-brand-logo svg, .m-side-foot .m-brand-logo img {
  height: 14px;
  max-width: 80px;
}

/* View settings applied via root data attributes */
:root[data-labels="off"] .m-label { opacity: 0 !important; }
:root[data-labels="on"] .m-label { opacity: 1 !important; }

/* ── port label chips (LOD) ── */
.m-portlabel { opacity: 0; transition: opacity 250ms var(--ease-out); pointer-events: none; cursor: pointer; }
:root[data-zoom="near"] .m-portlabel { opacity: 1; pointer-events: auto; }
:root[data-zoom="mid"][data-ports="on"] .m-portlabel { opacity: 0.92; pointer-events: auto; }
:root[data-zoom="far"] .m-portlabel:not(.is-hot) { opacity: 0 !important; pointer-events: none !important; }
:root[data-ports="off"] .m-portlabel:not(.is-hot) { opacity: 0 !important; pointer-events: none !important; }
.m-portlabel.is-hot { opacity: 1 !important; pointer-events: auto !important; }
.m-portlabel rect { fill: var(--bg); stroke: var(--line-strong); stroke-width: 1; rx: 9px; }
.m-portlabel text { fill: var(--ink); font: 500 9px var(--font-mono); }
.m-portlabel.is-hot rect { stroke: var(--m-accent); }
.m-portsum text { fill: var(--ink); font-weight: 700; }

.m-btn {
  background: none;
  border: 1px solid var(--line);
  color: var(--ink);
  border-radius: var(--radius-xl);
  padding: 5px 12px;
  font: 500 13px/1.2 var(--font-sans);
  cursor: pointer;
  transition: background 150ms var(--ease-out), border-color 150ms var(--ease-out);
}
.m-btn:hover { background: var(--muted); }
.m-btn:active { background: color-mix(in srgb, var(--ink) 10%, transparent); }

/* ── minimap ── */
.m-minimap {
  position: absolute;
  right: calc(20px + var(--ctl-w));
  bottom: 12px;
  z-index: 20;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  padding: 5px;
  box-shadow: var(--shadow-sm);
  transition: right 250ms var(--ease-out), border-color 150ms var(--ease-out);
  touch-action: none;
  overscroll-behavior: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.m-minimap:hover { border-color: var(--line-strong); }
.m-minimap > svg {
  display: block;
  cursor: crosshair;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}
.m-mini-toggle {
  position: absolute;
  bottom: calc(100% + 4px);
  right: 0;
  z-index: 1;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  color: var(--ink-dim);
  cursor: pointer;
  padding: 0;
  opacity: 0;
  transition: opacity 150ms var(--ease-out), background 150ms var(--ease-out), color 150ms var(--ease-out);
}
.m-mini-toggle svg { width: 14px; height: 14px; display: block; }
.m-minimap:hover .m-mini-toggle, .m-mini-toggle:focus-visible { opacity: 1; }
.m-mini-toggle:hover { background: var(--bg-raise); color: var(--ink); }
.m-minimap.collapsed { padding: 4px; border-radius: var(--radius-lg); }
.m-minimap.collapsed > svg { display: none; }
.m-minimap.collapsed .m-mini-toggle {
  position: static;
  opacity: 1;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  background: none;
  border: 1px solid transparent;
  color: var(--ink-dim);
  display: grid;
  place-items: center;
}
.m-minimap.collapsed .m-mini-toggle svg { width: 16px; height: 16px; display: block; }
.m-minimap.collapsed .m-mini-toggle:hover {
  background: var(--bg-raise);
  border-color: var(--line);
  color: var(--ink);
}
.m-mini-world {
  fill: color-mix(in srgb, var(--ink) 4%, transparent);
  stroke: color-mix(in srgb, var(--line) 75%, transparent);
  stroke-width: 1;
}
.m-mini-zone {
  fill: color-mix(in srgb, var(--m-zone-accent, var(--zone)) 16%, transparent);
  stroke: color-mix(in srgb, var(--m-zone-accent, var(--zone)) 48%, transparent);
  stroke-width: 1;
}
.m-mini-dot { fill: var(--ink-dim); }
.m-mini-dot.m-status-up { fill: color-mix(in srgb, var(--up) 82%, var(--ink-dim)); }
.m-mini-dot.m-status-down { fill: var(--down); }
.m-mini-dot.m-status-degraded { fill: var(--degraded); }
.m-mini-dot.m-status-planned { fill: var(--planned); }
.m-mini-view {
  fill: color-mix(in srgb, var(--m-accent) 12%, transparent);
  stroke: var(--m-accent);
  stroke-width: 1.3;
  cursor: grab;
  touch-action: none;
  pointer-events: all;
}
.m-mini-view.m-mini-whole {
  fill: none;
  stroke-opacity: .5;
  cursor: crosshair;
}
.m-minimap.m-dragging,
.m-minimap.m-dragging > svg,
.m-minimap.m-dragging .m-mini-view {
  cursor: grabbing !important;
}

/* ── Separate Sibling Rounded Inspector Card + Resizable Dual-Device Split (desktop & tablet >= 768px) ── */
.m-inspector-resizer {
  display: none;
}
.m-inspector {
  --inspector-cur-w: var(--inspector-w);
  position: relative;
  width: var(--inspector-cur-w);
  max-width: 64vw;
  margin: 8px 8px 8px 0;
  height: calc(100% - 16px);
  background: var(--bg);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
  z-index: 22;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow: hidden;
  opacity: 1;
  visibility: visible;
  transition: width 250ms var(--ease-out), margin 250ms var(--ease-out), opacity 150ms var(--ease-out), border-color 150ms var(--ease-out), visibility 0s linear 0s;
}
.m-inspector.is-dual[data-split-dir="horizontal"] {
  --inspector-cur-w: var(--inspector-dual-w, 660px);
}
.m-inspector.is-resizing {
  transition: none !important;
}
.m-inspector-split {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
  width: 100%;
  height: 100%;
}
.m-inspector[data-split-dir="horizontal"] .m-inspector-split {
  flex-direction: row;
}
.m-inspector-slot {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.m-inspector.is-dual .m-slot-primary {
  flex: 0 0 calc(var(--split-ratio, 50%) - 0.5px);
}
.m-inspector-split-handle {
  position: relative;
  flex: 0 0 1px;
  background: var(--line);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: col-resize;
  user-select: none;
  touch-action: none;
  z-index: 5;
}
.m-inspector-split-handle::after {
  content: "";
  position: absolute;
  inset: 0 -4px;
}
.m-inspector-split-grip {
  position: relative;
  z-index: 1;
  width: 4px;
  height: 24px;
  border-radius: 4px;
  background: var(--line-strong);
  transition: background 150ms var(--ease-out);
  flex-shrink: 0;
}
.m-inspector-split-handle:hover .m-inspector-split-grip {
  background: var(--ink-dim);
}
.m-inspector[data-split-dir="vertical"] .m-inspector-split-handle {
  cursor: row-resize;
}
.m-inspector[data-split-dir="vertical"] .m-inspector-split-handle::after {
  inset: -4px 0;
}
.m-inspector[data-split-dir="vertical"] .m-inspector-split-grip {
  width: 24px;
  height: 4px;
}
@media (min-width: 768px) {
  .m-inspector-resizer {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 8px;
    margin-left: -8px;
    height: 100%;
    cursor: col-resize;
    flex-shrink: 0;
    user-select: none;
    touch-action: none;
    z-index: 26;
  }
  .m-inspector-resizer::after {
    content: "";
    position: absolute;
    inset: 0 -4px;
  }
  .m-inspector-resizer:has(+ .m-inspector[hidden]) {
    display: none;
  }
  .m-inspector-resizer-pill {
    width: 4px;
    height: 28px;
    border-radius: 4px;
    background: var(--line-strong);
    transition: background 150ms var(--ease-out);
  }
  .m-inspector-resizer:hover .m-inspector-resizer-pill {
    background: var(--ink-dim);
  }
  .m-inspector[hidden] {
    display: flex !important;
    width: 0 !important;
    margin: 8px 0 !important;
    border-width: 0 !important;
    border-color: transparent !important;
    box-shadow: none !important;
    opacity: 0 !important;
    pointer-events: none !important;
    visibility: hidden;
    transition: width 250ms var(--ease-out), margin 250ms var(--ease-out), opacity 150ms var(--ease-out), border-color 150ms var(--ease-out), visibility 0s linear 250ms;
  }
  .m-inspector-split {
    min-width: var(--inspector-cur-w);
  }
}
.m-drawer-foot { display: none !important; }
.m-sheet-drag-handle { display: none; }

.m-inspector-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}
.m-insp-act {
  width: 24px;
  height: 24px;
  border-radius: var(--radius-xl);
  background: transparent;
  border: 0;
  color: var(--ink-dim);
  cursor: pointer;
  display: grid;
  place-items: center;
  padding: 0;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
  flex-shrink: 0;
}
.m-insp-act:hover {
  background: var(--muted);
  color: var(--ink);
}
.m-insp-act[aria-pressed="true"] {
  background: var(--muted);
  color: var(--ink);
}

.m-inspector-head {
  display: flex;
  align-items: center;
  min-height: var(--topbar-height);
  padding: 0 14px;
  gap: 10px;
  border-bottom: 1px solid var(--line);
  background: var(--bg);
  flex: none;
}
.m-inspector-id {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.m-inspector-title {
  font: 600 14px/1.3 var(--font-sans);
  letter-spacing: -.01em;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.m-inspector-desc {
  font: 400 12px/1.35 var(--font-sans);
  color: var(--ink-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.m-inspector-desc:empty { display: none; }
.m-inspector-close {
  width: 24px;
  height: 24px;
  border-radius: var(--radius-xl);
  background: transparent;
  border: 0;
  color: var(--ink-dim);
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
  flex-shrink: 0;
}
.m-inspector-close:hover {
  background: var(--muted);
  color: var(--ink);
}

/* Segmented shadcn base-rhea TabsList (h-8 rounded-2xl bg-muted p-[3px] border-0, scrollable when 5+ tabs) */
.m-inspector-tabs {
  display: flex;
  align-items: center;
  height: 32px;
  gap: 2px;
  margin: 10px 12px 2px;
  padding: 3px;
  background: var(--muted);
  border: 0;
  border-radius: var(--radius-xl);
  overflow-x: auto;
  overflow-y: hidden;
  flex-shrink: 0;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.m-inspector-tabs::-webkit-scrollbar { display: none; }
.m-tab-btn {
  flex: 1 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 5px;
  background: transparent;
  border: 1px solid transparent;
  outline: none;
  color: var(--ink-dim);
  font: 500 12px/1 var(--font-sans);
  padding: 0 8px;
  border-radius: var(--radius-xl);
  cursor: pointer;
  white-space: nowrap;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out), border-color 150ms var(--ease-out);
  user-select: none;
}
.m-tab-btn:hover { color: var(--ink); }
.m-tab-btn.active,
.m-tab-btn.is-active {
  background: var(--bg);
  border-color: color-mix(in srgb, var(--ink) 8%, transparent);
  color: var(--ink);
  font-weight: 500;
  box-shadow: var(--shadow-sm);
}
html[data-theme="dark"] .m-tab-btn.active,
html[data-theme="dark"] .m-tab-btn.is-active {
  background: color-mix(in srgb, var(--ink) 7%, var(--muted));
  border-color: color-mix(in srgb, var(--ink) 14%, transparent);
  box-shadow: none;
}
.m-inspector-pane {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.m-inspector-pane[hidden] { display: none !important; }

/* ── Inspector Cable Hero (PatchCord / LagBundle + connected devices) ── */
.m-cable-hero {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  border-radius: var(--radius-xl);
  border: 1px solid var(--line);
  background: var(--panel);
}
.m-cable-endpoints {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
}
.m-cable-ep {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 9px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background: var(--bg);
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  min-width: 0;
  transition: background 150ms var(--ease-out), border-color 150ms var(--ease-out);
}
.m-cable-ep:hover {
  background: var(--muted);
  border-color: var(--line-strong);
}
.m-cable-ep-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.m-cable-ep-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  display: block;
}
.m-cable-ep-name {
  font: 600 12px/1.2 var(--font-sans);
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.m-cable-ep-port {
  font: 500 11px/1.1 var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--ink-dim);
  background: var(--muted);
  padding: 2px 6px;
  border-radius: var(--radius);
  width: fit-content;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.m-cable-svg-wrap {
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background: var(--bg);
  padding: 8px 6px;
  overflow: hidden;
}
.m-cable-svg {
  display: block;
  width: 100%;
  height: auto;
}
.m-cable-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.m-cable-compare-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 10px;
  border-radius: var(--radius-xl);
  border: 1px solid var(--line);
  background: transparent;
  color: var(--ink);
  font: 500 12px/1 var(--font-sans);
  cursor: pointer;
  transition: background 150ms var(--ease-out), border-color 150ms var(--ease-out);
}
.m-cable-compare-btn:hover {
  background: var(--muted);
  border-color: var(--line-strong);
}

/* ── Inspector Node Hardware View (Ports / Patch Panel / Front Panel / AP / ONT) ── */
.m-insp-hwcard {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  background: var(--bg);
  overflow: hidden;
}
.m-insp-hwbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-bottom: 1px solid var(--line);
  background: var(--panel);
}
.m-insp-hwkind {
  font: 600 12px/1.1 var(--font-sans);
  color: var(--ink);
}
.m-insp-hwmeta {
  font: 500 11px/1.1 var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--ink-dim);
}
.m-insp-hwstage {
  padding: 10px 8px;
  background: color-mix(in srgb, var(--ink) 2.5%, var(--bg));
  overflow-x: auto;
  scrollbar-width: thin;
}
.m-hw-svg {
  display: block;
  width: 100%;
  min-width: 260px;
  height: auto;
}
.m-hw-slot {
  cursor: pointer;
  outline: none;
}
.m-hw-slot-ring {
  stroke: transparent;
  transition: stroke 120ms var(--ease-out);
}
.m-hw-slot:hover .m-hw-slot-ring,
.m-hw-slot:focus-visible .m-hw-slot-ring {
  stroke: color-mix(in srgb, var(--ink) 45%, transparent);
}
.m-hw-slot.is-active .m-hw-slot-ring {
  stroke: #19A9B8;
}
.m-wire-diagram {
  display: block;
  height: auto;
}
.m-wire-cable {
  cursor: pointer;
  outline: none;
  opacity: 0.92;
  transition: opacity 120ms var(--ease-out);
}
.m-wire-cable:hover,
.m-wire-cable.is-active {
  opacity: 1;
}
.m-wire-peer {
  cursor: pointer;
  outline: none;
}
.m-wire-peer-bg {
  transition: stroke 120ms var(--ease-out), fill 120ms var(--ease-out);
}
.m-wire-peer:hover .m-wire-peer-bg,
.m-wire-peer:focus-visible .m-wire-peer-bg {
  fill: var(--muted);
  stroke: var(--line-strong);
}
.m-wire-peer.is-active .m-wire-peer-bg {
  stroke: #19A9B8;
  stroke-width: 1.5;
}
.m-insp-portstrip {
  display: flex;
  flex-wrap: nowrap;
  gap: 4px;
  padding: 2px;
}
.m-insp-portcell {
  flex: 0 0 auto;
  min-width: 56px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 5px 5px 6px;
  border-radius: var(--radius-lg);
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink);
  cursor: pointer;
  transition: background 120ms var(--ease-out), border-color 120ms var(--ease-out);
}
.m-insp-portcell:hover {
  background: var(--muted);
  border-color: var(--line);
}
.m-insp-portcell.is-active {
  background: var(--panel);
  border-color: #19A9B8;
}
.m-insp-portid {
  font: 600 10px/1.1 var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--ink);
  max-width: 64px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.m-port-svg {
  display: block;
  height: auto;
}
.m-insp-pips {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  height: 4px;
}
.m-insp-pip {
  display: inline-block;
  height: 3px;
  border-radius: 9999px;
}
.m-insp-peer {
  font: 500 10px/1.1 var(--font-sans);
  color: var(--ink-dim);
  max-width: 64px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.m-insp-portfoot {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border-top: 1px solid var(--line);
  background: var(--panel);
  font: 500 11.5px/1.3 var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--ink-dim);
  min-width: 0;
}
.m-insp-portfoot strong {
  color: var(--ink);
  font-weight: 600;
  flex-shrink: 0;
}
.m-insp-portfoot > span:last-child {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.m-insp-portfoot-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  flex-shrink: 0;
}

/* Connected devices list directly below hardware view */
.m-conn-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.m-conn-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font: 600 12px/1.2 var(--font-sans);
  color: var(--ink);
}
.m-conn-count {
  font: 500 11px/1 var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--ink-dim);
}
.m-conn-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  overflow: hidden;
  background: var(--bg);
}
.m-conn-list > li + li {
  border-top: 1px solid var(--line);
}
.m-conn-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border: 0;
  background: transparent;
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  transition: background 120ms var(--ease-out);
}
.m-conn-row:hover,
.m-conn-row.is-active {
  background: var(--muted);
}
.m-conn-row.is-active {
  box-shadow: inset 2px 0 0 #19A9B8;
}
.m-conn-main {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.m-conn-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  display: block;
}
.m-conn-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.m-conn-name {
  font: 500 12.5px/1.2 var(--font-sans);
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.m-conn-ports {
  font: 500 11px/1.15 var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--ink-dim);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.m-conn-badge {
  flex-shrink: 0;
  font: 500 10.5px/1 var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--ink-dim);
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 3px 6px;
}

/* ── zoom controls: vertical dock in bottom-right of stage wrap (base-rhea rounded-2xl + size-7 buttons) ── */
.m-controls {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 25;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 4px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
  transition: right 250ms var(--ease-out), bottom 250ms var(--ease-out);
}
.m-controls .m-btn {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-lg);
  display: grid;
  place-items: center;
  background: none;
  box-shadow: none;
  color: var(--ink-dim);
  cursor: pointer;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
}
.m-controls .m-btn:hover {
  background: var(--muted);
  border-color: transparent;
  color: var(--ink);
}
.m-controls .m-btn:active {
  background: color-mix(in srgb, var(--ink) 10%, transparent);
}
.m-ctl-sep {
  height: 1px;
  background: var(--line);
  margin: 2px 4px;
}

/* Desktop hides mobile-only unified Drawer footer & connections block */
.m-drawer-footer,
.m-drawer-mobile-extra {
  display: none;
}
/* phone-only chrome; the phone block below shows it */

.m-mobile-bar, .m-side-picker, .m-wm-attr {
  display: none;
}

/* ── Tablet overrides (768px - 1024px) ── */
@media (max-width: 1024px) and (min-width: 768px) {
  .m-main-column,
  .m-sidebar.is-collapsed ~ .m-main-column {
    margin: 8px;
    height: calc(100% - 16px);
    border-radius: var(--radius-xl);
  }
  .m-sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    height: auto;
    width: 288px;
    max-width: 85vw;
    background: var(--panel);
    border-right: 1px solid var(--line);
    border-radius: 0 var(--radius-xl) var(--radius-xl) 0;
    box-shadow: var(--shadow);
    z-index: 60;
    transform: translateX(-100%);
    opacity: 1;
    transition: transform 250ms var(--ease-out);
  }
  .m-sidebar.is-collapsed {
    width: 288px !important;
    border-right: 1px solid var(--line) !important;
    opacity: 1;
    pointer-events: none;
    transform: translateX(-100%);
  }
  .m-sidebar.open {
    transform: translateX(0);
    width: 288px !important;
    opacity: 1;
    pointer-events: auto;
  }
  .m-sidebar-close.m-mob-only {
    display: inline-flex !important;
  }
  .m-sidebar-inner {
    min-width: 0;
    width: 100%;
  }
  .m-sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgb(0 0 0 / .36);
    -webkit-backdrop-filter: blur(6px);
    backdrop-filter: blur(6px);
    z-index: 55;
    opacity: 0;
    pointer-events: none;
    transition: opacity 250ms var(--ease-out);
  }
  body:has(.m-sidebar.open) .m-sidebar-backdrop,
  .m-sidebar.open + .m-sidebar-backdrop {
    opacity: 1;
    pointer-events: auto;
  }
  .m-inspector {
    width: 340px;
    max-width: 44vw;
  }
}

/* ── Mobile / Phone Layout: Personal Design System Spacious Shell (< 768px) ── */
@media (max-width: 767px) {
  :root {
    --shell-padding: 0px !important;
    --card-radius: 20px !important;
    --topbar-height: 0px !important;
    --mobile-nav-height: 52px;
  }

  body {
    padding: 0 !important;
    margin: 0 !important;
    background: var(--bg-raise);
  }

  #marrow-chrome {
    flex-direction: column;
    background: var(--bg-raise);
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }

  /* 52px top mobile header bar sitting directly on --bg-raise shell frame */
  .m-mobile-bar {
    display: flex !important;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    height: calc(var(--mobile-nav-height) + env(safe-area-inset-top, 0px));
    padding: env(safe-area-inset-top, 0px) max(10px, env(safe-area-inset-right, 0px)) 0 max(14px, env(safe-area-inset-left, 0px));
    background: var(--bg-raise);
    border: 0;
    flex-shrink: 0;
    z-index: 30;
  }
  .m-mobile-left {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    flex: 1;
  }
  .m-mobile-brand {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .m-mobile-brand svg.m-fibre {
    height: 16px;
    width: auto;
    display: block;
  }
  .m-mobile-brand .m-brand-logo svg,
  .m-mobile-brand .m-brand-logo img {
    height: 16px;
    max-width: 84px;
    width: auto;
    display: block;
  }
  .m-mobile-title {
    min-width: 0;
    padding: 4px 6px;
    margin-left: -6px;
    border-radius: var(--radius-sm);
    background: transparent;
    border: 0;
    color: var(--ink);
    text-align: left;
    cursor: pointer;
    font: 600 14px/1.3 var(--font-sans);
    letter-spacing: -.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    -webkit-tap-highlight-color: transparent;
    transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
  }
  .m-mobile-title:hover,
  .m-mobile-title:active {
    background: var(--sidebar-accent);
  }
  .m-mobile-actions {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
  }
  .m-mobile-btn {
    width: 36px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--ink-dim);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    -webkit-tap-highlight-color: transparent;
    transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
  }
  .m-mobile-btn svg {
    width: 18px;
    height: 18px;
    display: block;
    flex: none;
  }
  .m-mobile-btn:hover,
  .m-mobile-btn:active,
  .m-mobile-btn[aria-expanded="true"] {
    background: var(--sidebar-accent);
    color: var(--ink);
  }

  /* Inset 20px-radius mobile stage card framed by 8px --bg-raise margins */
  .m-main-column,
  .m-sidebar.is-collapsed ~ .m-main-column {
    margin: 0 8px max(8px, env(safe-area-inset-bottom, 0px)) 8px !important;
    flex: 1 1 0 !important;
    min-height: 0 !important;
    height: auto !important;
    border: 1px solid var(--line) !important;
    border-radius: var(--radius-xl) !important;
    background: var(--bg) !important;
    box-shadow: var(--shadow-sm) !important;
    overflow: hidden;
  }

  .m-command-bar {
    display: none !important;
  }

  .m-desk-only { display: none !important; }
  .m-mob-only { display: inline-flex !important; }
  .m-minimap { display: none !important; }

  /* Constant-size stage on phone: overlay sheet floats without reflowing the canvas */
  .m-stage-body {
    display: flex;
    flex: 1;
    width: 100%;
    height: 100%;
    min-height: 0;
    position: relative;
    overflow: hidden;
  }
  .m-stage-wrap {
    flex: 1;
    width: 100%;
    height: 100%;
    min-height: 0;
    position: relative;
    overflow: hidden;
  }

  /* no floating zoom stack on phones: pinch and double-tap zoom, Fit is in the header bar */
  .m-controls { display: none !important; }

  .m-watermark[data-mode] {
    left: 14px;
    bottom: 10px;
    max-width: calc(100% - 28px);
    line-height: 1;
  }
  .m-watermark span, .m-watermark small { display: none !important; }
  .m-wm-attr {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font: normal 600 10px/1 var(--font-sans);
    letter-spacing: .14em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--ink) 32%, transparent);
  }

  .m-inspector-tabs {
    height: 36px;
    margin: 8px 12px 0;
  }
  .m-inspector-tabs .m-tab-btn {
    min-height: 30px;
    padding: 0 11px;
    font-size: 12.5px;
  }
  .m-menubar {
    margin: 8px 12px 10px;
    padding: 3px;
  }
  .m-menubar button {
    padding: 0 12px;
    min-height: 36px;
    font-size: 12.5px;
  }
  .m-ctxmenu {
    z-index: 75 !important;
    max-width: calc(100vw - 24px);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow);
  }
  .m-ctx-item {
    min-height: 40px;
    font-size: 13px;
    padding: 0 12px 0 8px;
  }

  /* Inset floating 20px-radius pop-out navigation drawer */
  /* Personal Design System right-edge full-height mobile sidebar sheet (#shell-sidebar-mobile) */
  .m-sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    right: 0;
    left: auto;
    height: auto;
    width: 85%;
    max-width: 380px;
    background: var(--bg);
    border: 0;
    border-left: 1px solid var(--line);
    border-radius: 0;
    box-shadow: var(--shadow);
    z-index: 60;
    transform: translateX(100%);
    opacity: 1;
    padding-top: env(safe-area-inset-top, 0px);
    padding-right: env(safe-area-inset-right, 0px);
    padding-bottom: env(safe-area-inset-bottom, 0px);
    transition: transform 250ms var(--ease-out);
  }
  .m-sidebar.is-collapsed {
    width: 85% !important;
    max-width: 380px;
    border: 0 !important;
    border-left: 1px solid var(--line) !important;
    opacity: 1;
    pointer-events: none;
    transform: translateX(100%);
  }
  .m-sidebar.open {
    transform: translateX(0);
    width: 85% !important;
    max-width: 380px;
    border: 0 !important;
    border-left: 1px solid var(--line) !important;
    opacity: 1;
    pointer-events: auto;
  }
  .m-sidebar-inner {
    min-width: 0;
    width: 100%;
  }
  .m-side-header {
    min-height: var(--mobile-nav-height);
    padding: 6px 10px 6px 14px;
    border-bottom: 0;
  }
  .m-side-id strong, .m-side-title {
    font-size: 14.5px;
  }
  .m-sidebar-close {
    border-color: transparent !important;
  }
  .m-sidebar-inner section {
    padding: 8px 12px;
  }
  .m-sidebar h4 {
    padding: 0 10px;
    margin: 4px 0 4px;
  }
  .m-side-row,
  .m-net-row {
    min-height: 36px;
    padding: 6px 10px;
    font-size: 14px;
  }
  .m-side-row em {
    padding: 2px 7px;
    border-radius: var(--radius-full);
    background: var(--bg-raise);
    font-size: 11.5px;
  }
  .m-side-foot {
    padding: 10px 14px;
    border-top: 1px solid var(--line);
  }
  .m-sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgb(0 0 0 / .34);
    -webkit-backdrop-filter: blur(6px);
    backdrop-filter: blur(6px);
    z-index: 55;
    opacity: 0;
    pointer-events: none;
    transition: opacity 250ms var(--ease-out);
  }
  html:not([data-theme="dark"]) .m-sidebar-backdrop {
    background: rgb(0 0 0 / .18);
  }
  body:has(.m-sidebar.open) .m-sidebar-backdrop,
  .m-sidebar.open + .m-sidebar-backdrop {
    opacity: 1;
    pointer-events: auto;
  }
  .m-side-picker {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: none;
    padding: 2px 12px 6px;
    border-bottom: 0;
    background: transparent;
    font: 500 12px/1.3 var(--font-sans);
    letter-spacing: 0;
    text-transform: none;
    color: var(--ink-faint);
  }
  .m-side-picker > span {
    display: none;
  }
  .m-side-picker select {
    width: 100%;
    min-height: 38px;
    padding: 0 12px;
    background: var(--bg-raise);
    color: var(--ink);
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    font: 500 14px var(--font-sans);
    letter-spacing: 0;
    text-transform: none;
  }

  /* In-card shadcn Drawer (< 768px): lives strictly INSIDE .m-main-column's 20px curved frame,
     showing the live diagram on the top half (50%) and pulling up cleanly within the curved card */
  @keyframes mDrawerUp {
    from { transform: translateY(100%); }
    to { transform: translateY(0); }
  }

  .m-inspector {
    position: absolute;
    top: auto !important;
    left: 8px !important;
    right: 8px !important;
    bottom: max(8px, env(safe-area-inset-bottom, 0px)) !important;
    width: auto !important;
    max-width: calc(100% - 16px) !important;
    height: calc((100% - var(--mobile-nav-height) - env(safe-area-inset-top, 0px) - 8px) * 0.5);
    max-height: calc(100% - var(--mobile-nav-height) - env(safe-area-inset-top, 0px) - 16px) !important;
    border: 1px solid var(--line);
    border-radius: var(--radius-xl);
    background: var(--panel);
    box-shadow: var(--shadow);
    z-index: 35;
    padding-bottom: 0;
    margin: 0 !important;
    overflow: hidden;
    transform: translateY(0);
    animation: mDrawerUp 280ms cubic-bezier(0.32, 0.72, 0, 1);
    transition: height 280ms cubic-bezier(0.32, 0.72, 0, 1), transform 260ms cubic-bezier(0.32, 0.72, 0, 1);
  }
  .m-inspector[data-sheet-snap="half"],
  .m-inspector[data-sheet="half"] {
    height: calc((100% - var(--mobile-nav-height) - env(safe-area-inset-top, 0px) - 8px) * 0.5);
  }
  .m-inspector[data-sheet-snap="full"],
  .m-inspector[data-sheet="full"] {
    height: calc(100% - var(--mobile-nav-height) - env(safe-area-inset-top, 0px) - 16px);
  }
  .m-inspector.is-dragging {
    transition: none !important;
    animation: none !important;
  }
  .m-inspector.is-closing {
    transform: translateY(100%) !important;
  }
  .m-sheet-drag-handle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 26px;
    padding: 10px 0 4px;
    cursor: grab;
    flex-shrink: 0;
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
  }
  .m-sheet-drag-handle::before {
    content: "";
    display: block;
    width: 44px;
    height: 5px;
    background: var(--line-strong);
    border-radius: var(--radius-full);
  }
  .m-inspector-head {
    padding: 4px 16px 10px;
    background: transparent;
    border-bottom: 1px solid var(--line);
  }
  /* Pure in-card Drawer uses pull-up/pull-down + DrawerFooter Close (keeps scrollable base-rhea Tabs visible for Custom Fields / Interfaces / Config) */
  .m-inspector-split {
    flex-direction: column !important;
    min-width: 0 !important;
  }
  .m-slot-secondary,
  .m-inspector-split-handle,
  .m-inspector-actions,
  .m-inspector-resizer {
    display: none !important;
  }
  .m-inspector-head .m-inspector-close {
    display: none !important;
  }
  .m-inspector-title {
    font-size: 15.5px;
    font-weight: 600;
  }
  .m-inspector-desc {
    font-size: 12.5px;
  }
  .m-drawer-mobile-extra {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .m-drawer-subhead {
    font: 600 12px/1.3 var(--font-sans);
    color: var(--ink-faint);
    padding-top: 8px;
    border-top: 1px solid var(--line);
  }
  .m-drawer-footer {
    display: flex;
    padding: 10px 16px 12px;
    border-top: 1px solid var(--line);
    background: var(--panel);
    flex-shrink: 0;
  }
  .m-drawer-close-btn {
    width: 100%;
    height: 38px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--line);
    background: var(--bg-raise);
    color: var(--ink);
    font: 500 13.5px/1 var(--font-sans);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background 150ms var(--ease-out);
  }
  .m-drawer-close-btn:active {
    background: var(--line);
  }
  .m-inspector[hidden],
  .m-inspector[data-sheet="closed"],
  .m-inspector[data-sheet-snap="closed"] {
    display: none !important;
  }
}

/* ── touch targets: 44 × 44 px wherever the pointer is a finger ── */
@media (max-width: 767px), (pointer: coarse) {
  :root { --ctl-w: 54px; }
  .m-controls .m-btn,
  .m-inspector-close,
  .m-sidebar-close {
    width: 44px !important;
    height: 44px !important;
    min-width: 44px !important;
    min-height: 44px !important;
    display: grid !important;
    place-items: center !important;
  }
  .m-controls .m-btn svg,
  .m-inspector-close svg,
  .m-sidebar-close svg {
    width: 20px;
    height: 20px;
  }
  .m-mini-toggle { opacity: 1; }
}

/* ── Curated Inspector Body, Unboxed Hairline Facts & Accordions ── */
.m-inspector-body {
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 10px 14px 14px;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
@media (max-width: 767px) {
  .m-inspector-body {
    flex: 1;
    padding: 12px 16px 24px;
  }
}
.m-inspector-body h3 {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
  color: var(--ink-faint);
  margin: 12px 0 6px;
}

/* Borderless hairline collapsible sections — zero grey boxes-in-boxes */
.m-inspector-section {
  margin-top: 4px;
  border: 0;
  border-top: 1px solid var(--line);
  border-radius: 0;
  background: transparent;
  overflow: visible;
}
.m-inspector-section summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0 6px;
  cursor: pointer;
  list-style: none;
  user-select: none;
  background: transparent;
  color: var(--ink-faint);
  transition: color 150ms var(--ease-out);
}
.m-inspector-section summary:hover,
.m-inspector-section summary:hover h3 {
  color: var(--ink);
}
.m-inspector-section summary::-webkit-details-marker {
  display: none;
}
.m-inspector-section summary h3 {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
  color: var(--ink-faint);
  transition: color 150ms var(--ease-out);
}
.m-section-chevron {
  color: var(--ink-faint);
  transition: transform 200ms var(--ease-out);
}
.m-inspector-section[open] .m-section-chevron {
  transform: rotate(180deg);
}
.m-section-body {
  padding: 4px 0 8px;
  border-top: 0;
  background: transparent;
}

/* Unboxed hairline tables */
.m-table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 0;
  border-radius: 0;
  background: transparent;
}
.m-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
.m-table th,
.m-inspector-body .m-table th {
  background: transparent;
  color: var(--ink-faint);
  font: 500 12px/1.3 var(--font-sans);
  text-transform: none;
  letter-spacing: 0;
  text-align: left;
  padding: 6px 8px 6px 0;
  border-bottom: 1px solid var(--line);
}
.m-table td,
.m-inspector-body .m-table td {
  padding: 7px 8px 7px 0;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 60%, transparent);
  color: var(--ink);
  font: 400 12px/1.4 var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.m-inspector-body .m-table td:last-child {
  font-family: var(--font-sans);
  color: var(--ink-dim);
  padding-right: 0;
}
.m-table tbody tr {
  transition: background 150ms var(--ease-out);
}
.m-table tbody tr:hover td {
  background: color-mix(in srgb, var(--ink) 3%, transparent);
}
.m-inspector-body .m-table tr:last-child td {
  border-bottom: none;
}

/* Single clean identity row */
.m-icon-badge {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
  flex-wrap: wrap;
}
.m-icon-badge > svg {
  width: 40px;
  height: 40px;
  background: var(--bg-raise);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 6px;
  flex-shrink: 0;
}
.m-quick-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

/* Dot status pill (base-rhea Badge: h-5.5 rounded-2xl) */
.m-status-badge,
.m-status-pill {
  display: inline-flex;
  align-items: center;
  height: 22px;
  gap: 6px;
  padding: 0 9px;
  border-radius: var(--radius-xl);
  font: 500 12px/1 var(--font-sans);
  letter-spacing: 0;
  text-transform: capitalize;
  background: var(--muted);
  color: var(--ink-dim);
  border: 1px solid transparent;
}
.m-status-badge .m-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--unknown);
  box-shadow: none;
  flex-shrink: 0;
}
.m-status-badge.m-status-up,
.m-status-pill.m-status-up {
  background: color-mix(in srgb, var(--up) 12%, transparent);
  color: var(--up);
  border-color: color-mix(in srgb, var(--up) 28%, transparent);
}
.m-status-badge.m-status-up .m-status-dot {
  background: var(--up);
}
.m-status-badge.m-status-down,
.m-status-pill.m-status-down {
  background: color-mix(in srgb, var(--down) 12%, transparent);
  color: var(--down);
  border-color: color-mix(in srgb, var(--down) 28%, transparent);
}
.m-status-badge.m-status-down .m-status-dot {
  background: var(--down);
}
.m-status-badge.m-status-degraded,
.m-status-pill.m-status-degraded {
  background: color-mix(in srgb, var(--degraded) 12%, transparent);
  color: var(--degraded);
  border-color: color-mix(in srgb, var(--degraded) 28%, transparent);
}
.m-status-badge.m-status-degraded .m-status-dot {
  background: var(--degraded);
}
.m-status-badge.m-status-planned,
.m-status-pill.m-status-planned {
  background: color-mix(in srgb, var(--planned) 12%, transparent);
  color: var(--ink-dim);
  border-color: var(--line);
}
.m-status-badge.m-status-planned .m-status-dot {
  background: var(--planned);
}

/* Click-to-copy mono chip & HA pair link */
.m-ip-chip {
  display: inline-flex;
  align-items: center;
  height: 22px;
  gap: 6px;
  font: 400 12px/1 var(--font-mono);
  font-variant-numeric: tabular-nums;
  padding: 0 8px;
  border-radius: var(--radius);
  background: var(--muted);
  border: 1px solid var(--line);
  color: var(--ink);
  cursor: pointer;
  user-select: all;
  transition: border-color 150ms var(--ease-out), background 150ms var(--ease-out);
}
.m-ip-chip:hover {
  border-color: var(--line-strong);
}
.m-ha-chip {
  display: inline-flex;
  align-items: center;
  height: 22px;
  gap: 5px;
  font: 500 12px/1 var(--font-sans);
  padding: 0 8px;
  border-radius: var(--radius);
  background: var(--muted);
  border: 1px solid var(--line);
  color: var(--ink);
  cursor: pointer;
  transition: background 150ms var(--ease-out), border-color 150ms var(--ease-out);
}
.m-ha-chip:hover {
  border-color: var(--m-accent);
  color: var(--m-accent);
}

/* Unboxed hairline key-value rows */
.m-facts {
  display: grid;
  grid-template-columns: 96px 1fr;
  font-size: 12.5px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}
.m-facts dt,
.m-facts dd {
  padding: 8px 0;
  border-bottom: 1px solid color-mix(in srgb, var(--line) 60%, transparent);
  display: flex;
  align-items: center;
}
.m-facts dt {
  color: var(--ink-dim);
  font: 400 12px/1.4 var(--font-sans);
  text-transform: none;
  letter-spacing: 0;
  padding-right: 12px;
}
.m-facts dd {
  overflow-wrap: anywhere;
  color: var(--ink);
  font: 400 12.5px/1.4 var(--font-sans);
}
.m-facts dt:nth-last-of-type(1),
.m-facts dd:nth-last-of-type(1) {
  border-bottom: 0;
}

/* Search Canvas Real-time Interaction — ZERO drop-shadow */
.is-search-active .m-node { transition: opacity 150ms var(--ease-out); }
.is-search-active .m-node.is-search-dim { opacity: 0.16 !important; }
.is-search-active .m-node.is-search-match {
  opacity: 1 !important;
}
.is-search-active .m-edge { opacity: 0.1 !important; transition: opacity 150ms var(--ease-out); }
.is-search-active .m-zone { opacity: 0.25 !important; transition: opacity 150ms var(--ease-out); }

/* Neighbor rows — 8px radius, ZERO translateY hover bounce */
.m-links {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.m-links button {
  width: 100%;
  text-align: left;
  background: transparent;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  color: var(--ink);
  font: 400 13px/1.35 var(--font-sans);
  cursor: pointer;
  display: grid;
  gap: 4px;
  transition: background 150ms var(--ease-out), border-color 150ms var(--ease-out);
}
.m-links button:hover {
  background: var(--bg-raise);
  border-color: var(--line-strong);
}
.m-link-other {
  font: 600 13px/1.3 var(--font-sans);
  color: var(--ink);
}
.m-link-ports {
  color: var(--ink-dim);
  font: 400 12px/1.3 var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.m-link-meta {
  color: var(--ink-dim);
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.m-swatch { width: 56px; height: 10px; flex: none; overflow: visible; }
.m-swatch .m-edge { cursor: default; opacity: .95; }
.focus-mode .m-swatch .m-edge:not(.is-path) { opacity: .95; }

.m-note {
  white-space: pre-wrap;
  font: 400 13px/1.6 var(--font-sans);
  max-width: 65ch;
  color: var(--ink);
}
.m-config {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  font: 400 12px/1.6 var(--font-mono);
  overflow-x: auto;
  white-space: pre;
  color: var(--ink);
}

/* ── spotlight command center ── */
.m-spotlight {
  position: fixed;
  inset: 0;
  z-index: 70;
  background: rgb(0 0 0 / .36);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 14vh;
}
.m-spotlight-box {
  width: min(560px, 92vw);
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  animation: mPop 150ms var(--ease-out);
}
@keyframes mPop { from { scale: .98; opacity: 0; } }
.m-spotlight-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  border-bottom: 1px solid var(--line);
  color: var(--ink-faint);
  flex: none;
}
.m-spotlight input {
  flex: 1;
  background: none;
  border: 0;
  outline: none;
  color: var(--ink);
  font: 400 15px/1.4 var(--font-sans);
  padding: 13px 0;
}
.m-spotlight input:focus-visible { outline: none; box-shadow: none; }
.m-spotlight input::placeholder { color: var(--ink-faint); }
.m-spotlight ul {
  list-style: none;
  padding: 6px;
  margin: 0;
  max-height: 46vh;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}
.m-spotlight li[data-idx] {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 13px;
}
.m-spotlight li.active, .m-spotlight li[data-idx]:hover { background: var(--bg-raise); }
.m-spotlight .m-cmd-h {
  padding: 6px 10px 4px;
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-faint);
}
.m-spotlight .m-cmd-s { height: 1px; background: var(--line); margin: 5px -6px; }
.m-spotlight li.m-empty {
  cursor: default;
  color: var(--ink-dim);
  display: flex;
  justify-content: center;
  padding: 18px 12px;
  font-size: 13px;
}
.m-cmd-ic {
  width: 16px;
  height: 16px;
  flex: none;
  display: grid;
  place-items: center;
  color: var(--ink-dim);
}
.m-cmd-ic svg { width: 16px; height: 16px; }
.m-cmd-kbd { margin-left: auto; flex: none; }
.m-hit-name {
  flex: 1;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.m-hit-sub {
  color: var(--ink-dim);
  font: 400 12px/1 var(--font-mono);
  font-variant-numeric: tabular-nums;
  flex: none;
}
.m-spotlight-foot {
  display: flex;
  gap: 16px;
  padding: 8px 14px;
  border-top: 1px solid var(--line);
  flex: none;
  font-size: 12px;
  color: var(--ink-faint);
}
.m-spotlight-foot span { display: inline-flex; align-items: center; gap: 5px; }
.m-spotlight-foot kbd { height: 18px; font-size: 12px; }

/* ── shadcn base-rhea DropdownMenuContent / ContextMenuContent (rounded-2xl p-1, items rounded-xl min-h-7) ── */
.m-ctxmenu {
  position: fixed;
  z-index: 75;
  min-width: 224px;
  max-width: 288px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow);
  padding: 4px;
  animation: mPop 120ms var(--ease-out);
}
.m-ctx-title {
  padding: 7px 10px 8px;
  font: 600 13px/1.3 var(--font-sans);
  color: var(--ink);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.m-ctx-title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.m-ctx-title-row > span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.m-ctx-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--unknown);
  flex-shrink: 0;
}
.m-ctx-dot.m-status-up { background: var(--up); }
.m-ctx-dot.m-status-down { background: var(--down); }
.m-ctx-dot.m-status-degraded { background: var(--degraded); }
.m-ctx-dot.m-status-planned { background: var(--planned); }
.m-ctx-title small {
  display: block;
  font: 400 12px/1.35 var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--ink-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.m-ctx-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 28px;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--radius-lg);
  background: none;
  color: var(--ink);
  font: 400 13.5px/1.3 var(--font-sans);
  text-align: left;
  cursor: pointer;
  transition: background 120ms var(--ease-out), color 120ms var(--ease-out);
}
.m-ctx-item:hover,
.m-ctx-item:focus-visible {
  background: var(--muted);
  outline: none;
}
.m-ctx-item.disabled { opacity: .45; cursor: default; }
.m-ctx-check {
  width: 16px;
  height: 16px;
  flex: none;
  display: grid;
  place-items: center;
  color: var(--ink-dim);
  transition: color 120ms var(--ease-out);
}
.m-ctx-item:hover .m-ctx-check,
.m-ctx-item:focus-visible .m-ctx-check {
  color: var(--ink);
}
.m-ctx-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.m-ctx-shortcut {
  margin-left: auto;
  padding-left: 12px;
  flex: none;
  font: 400 12px/1 var(--font-sans);
  color: var(--ink-faint);
}
.m-ctx-kbd {
  margin-left: auto;
  flex: none;
  height: 19px;
  padding: 0 6px;
  border-radius: 5px;
  background: var(--bg-raise);
  border: 1px solid var(--line);
  font: 500 11.5px/1 var(--font-mono);
  color: var(--ink-dim);
}
.m-ctx-sep { height: 1px; background: var(--line); margin: 4px -5px; }

/* ── curated About modal (20px outer radius, clean metadata, zero watermark clutter) ── */
.m-about-dialog {
  position: fixed;
  inset: 0;
  z-index: 47;
  background: rgb(0 0 0 / .36);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 8vh;
}
.m-about-box {
  position: relative;
  width: min(620px, 94vw);
  max-height: 84vh;
  display: flex;
  flex-direction: column;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow);
  overflow: hidden;
  animation: mPop 150ms var(--ease-out);
}
/* Kept in markup for chrome.test.ts; hidden visually per DESIGN.md */
.m-about-watermark {
  display: none !important;
}
.m-about-head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 24px 16px;
  border-bottom: 1px solid var(--line);
  flex: none;
  background: var(--panel);
}
.m-about-title-wrap { flex: 1; min-width: 0; }
.m-about-title {
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -.015em;
  margin: 0 0 4px;
  color: var(--ink);
}
.m-about-desc {
  font-size: 13.5px;
  color: var(--ink-dim);
  margin: 0;
  line-height: 1.55;
  max-width: 65ch;
}
.m-about-close {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  background: none;
  border: 0;
  color: var(--ink-dim);
  cursor: pointer;
  display: grid;
  place-items: center;
  flex: none;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
}
.m-about-close:hover { background: var(--bg-raise); color: var(--ink); }
.m-about-body {
  position: relative;
  z-index: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 18px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.m-about-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.m-about-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  background: var(--bg-raise);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  font: 500 12px/1.2 var(--font-sans);
  font-variant-numeric: tabular-nums;
  color: var(--ink-dim);
}
.m-about-pill.m-about-mono {
  font-family: var(--font-mono);
}
.m-about-content {
  font-size: 14px;
  line-height: 1.6;
  max-width: 65ch;
  color: var(--ink);
}
.m-about-content h1, .m-about-content h2, .m-about-content h3 {
  margin: 16px 0 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
}
.m-about-content p { margin: 0 0 10px; max-width: 65ch; }
.m-about-sections {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.m-about-hint {
  margin: 0;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  background: none;
  border-radius: 0;
  font-size: 12px;
  color: var(--ink-faint);
  line-height: 1.55;
  max-width: 65ch;
}
.m-about-hint code {
  font-family: var(--font-mono);
  font-size: 12px;
  padding: 1px 5px;
  background: var(--bg-raise);
  border: 1px solid var(--line);
  border-radius: 5px;
  color: var(--ink);
}
.m-about-foot {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  border-top: 1px solid var(--line);
  background: var(--panel);
  flex: none;
}
.m-about-credit {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  font-size: 12px;
  color: var(--ink-dim);
}
.m-about-credit-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--ink-dim);
  text-decoration: none;
  transition: color 150ms var(--ease-out);
}
.m-about-credit-link:hover { color: var(--ink); }
.m-about-credit-mark { display: inline-flex; align-items: center; color: var(--m-accent); }
.m-about-credit strong { color: var(--ink); font-weight: 600; }
.m-about-credit-gh {
  display: inline-flex;
  align-items: center;
  color: var(--ink-dim);
  opacity: 0.75;
  transition: opacity 150ms var(--ease-out), color 150ms var(--ease-out);
}
.m-about-credit-gh:hover { opacity: 1; color: var(--ink); }

/* ── keyboard-shortcuts guide ── */
.m-shortcuts {
  position: fixed;
  inset: 0;
  z-index: 46;
  background: rgb(0 0 0 / .36);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 11vh;
}
.m-shortcuts-box {
  width: min(460px, 92vw);
  max-height: 76vh;
  display: flex;
  flex-direction: column;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  overflow: hidden;
  animation: mPop 150ms var(--ease-out);
}
.m-shortcuts-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 16px 18px 12px;
  border-bottom: 1px solid var(--line);
  flex: none;
}
.m-shortcuts-head > div { flex: 1; }
.m-shortcuts-head strong { font-size: 15px; font-weight: 600; letter-spacing: -.01em; }
.m-shortcuts-head small { display: block; font-size: 12.5px; color: var(--ink-dim); margin-top: 2px; }
.m-shortcuts-close {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-sm);
  background: none;
  border: 0;
  color: var(--ink-dim);
  cursor: pointer;
  display: grid;
  place-items: center;
  flex: none;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out);
}
.m-shortcuts-close:hover { background: var(--bg-raise); color: var(--ink); }
.m-shortcuts-body {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px 18px 18px;
}
.m-shortcuts-body h5 {
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-faint);
  margin: 14px 0 4px;
}
.m-sc-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 5px 0;
  font-size: 13px;
}
.m-sc-row > span:first-child { color: var(--ink); }
.m-sc-keys { display: inline-flex; gap: 4px; flex: none; }

/* ── tooltip ── */
.m-tooltip {
  position: absolute;
  z-index: 30;
  pointer-events: none;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 7px 10px;
  font-size: 12px;
  display: grid;
  gap: 2px;
  box-shadow: var(--shadow);
  max-width: 320px;
}
.m-tooltip span { color: var(--ink-dim); }

/* ── document pages (inventory) ── */
.m-doc {
  flex: 1;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 24px 24px 48px;
  box-sizing: border-box;
}
.m-doc-body::before { display: none; }
.m-doc-inner { max-width: 980px; margin: 0 auto; }
.m-doc-inner:has(.m-inv-cols) { max-width: 1320px; }
.m-doc h1 { font-size: 20px; font-weight: 600; letter-spacing: -.01em; margin-bottom: 4px; }
.m-dim { color: var(--ink-dim); }
.m-inv-filter {
  margin: 16px 0 12px;
  width: min(360px, 100%);
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  color: var(--ink);
  font: 400 13px/1.4 var(--font-sans);
  padding: 8px 12px;
  outline: none;
  transition: border-color 150ms var(--ease-out);
}
.m-inv-filter::placeholder { color: var(--ink-faint); }
.m-inv-filter:focus {
  border-color: var(--ring);
  outline: 2px solid var(--ring);
  outline-offset: 1px;
}
.m-inventory { font-size: 13px; }
.m-inventory th { cursor: pointer; user-select: none; height: 36px; }
.m-inventory th:hover { color: var(--ink); }
.m-inventory td { padding: 7px 8px; }
.m-inventory td a { color: var(--ink); text-decoration: none; font-weight: 500; }
.m-inventory td a:hover { color: var(--m-accent); }

.m-inv-status { display: inline-flex; align-items: center; gap: 7px; color: var(--ink-dim); text-transform: capitalize; }
.m-inv-status i { width: 7px; height: 7px; border-radius: 50%; background: var(--unknown); flex: none; }
.m-inv-status.m-status-up i { background: var(--up); }
.m-inv-status.m-status-down i { background: var(--down); }
.m-inv-status.m-status-degraded i { background: var(--degraded); }
.m-inv-status.m-status-planned i { background: var(--planned); }

.m-inv-name { display: inline-flex; align-items: center; gap: 9px; }
.m-inv-ic {
  width: 24px;
  height: 24px;
  flex: none;
  display: grid;
  place-items: center;
  background: var(--bg-raise);
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 3px;
  overflow: hidden;
}
.m-inv-ic svg { width: 100%; height: 100%; display: block; }

.m-inv-bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 16px 0 14px; }
.m-inv-bar .m-inv-filter { margin: 0; }
.m-tabs {
  display: inline-flex;
  align-items: center;
  height: 32px;
  gap: 2px;
  padding: 3px;
  background: var(--muted);
  border: 0;
  border-radius: var(--radius-xl);
}
.m-tabs .m-tab {
  height: 100%;
  border: 1px solid transparent;
  background: none;
  color: var(--ink-dim);
  font: 500 13px/1 var(--font-sans);
  padding: 0 12px;
  border-radius: var(--radius-xl);
  cursor: pointer;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out), border-color 150ms var(--ease-out);
}
.m-tabs .m-tab.active {
  background: var(--bg);
  color: var(--ink);
  box-shadow: var(--shadow-sm);
}
html[data-theme="dark"] .m-tabs .m-tab.active {
  background: color-mix(in srgb, var(--ink) 7%, var(--muted));
  border-color: color-mix(in srgb, var(--ink) 14%, transparent);
  box-shadow: none;
}

.m-inv-group {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: 4px 16px 12px;
  margin-bottom: 14px;
}
.m-inv-group > header { display: flex; align-items: baseline; gap: 10px; padding: 13px 0 6px; }
.m-inv-group > header a, .m-inv-group > header { font-size: 14px; font-weight: 600; color: var(--ink); }
.m-inv-group > header a { text-decoration: none; }
.m-inv-group > header a:hover { color: var(--m-accent); }
.m-inv-group > header em { font-style: normal; font-size: 12px; font-weight: 400; color: var(--ink-faint); }
.m-inv-sub td { padding: 12px 8px 4px; font-size: 12px; font-weight: 500; color: var(--ink-faint); border-bottom: none; }

.m-inv-scroll { max-height: 320px; overflow-y: auto; overscroll-behavior: contain; }
.m-inv-scroll thead th { position: sticky; top: 0; background: var(--panel); z-index: 2; }
.m-inv-cols { display: flex; align-items: flex-start; }
.m-inv-col { flex: 1 1 0; min-width: 0; }
.m-inv-view[data-view="zones"] .m-inv-group { margin-bottom: 0; container-type: inline-size; }
.m-rsz-v {
  flex: 0 0 17px;
  align-self: stretch;
  position: relative;
  display: grid;
  place-items: center;
  cursor: col-resize;
  touch-action: none;
  user-select: none;
}
.m-rsz-v::before { content: ""; position: absolute; top: 12px; bottom: 12px; left: 50%; width: 1px; background: var(--line); }
.m-rsz-v .m-rsz-grip { width: 14px; height: 26px; position: relative; z-index: 1; }
.m-rsz-v:hover .m-rsz-grip { color: var(--ink); border-color: var(--ring); }
@container (max-width: 700px) { .m-inventory th:nth-child(2), .m-inventory td:nth-child(2) { display: none; } }
@container (max-width: 560px) { .m-inventory th:nth-child(4), .m-inventory td:nth-child(4) { display: none; } }
@container (max-width: 440px) { .m-inventory th:nth-child(6), .m-inventory td:nth-child(6) { display: none; } }
@media (max-width: 1080px) { .m-inv-cols { display: block; } .m-rsz-v { display: none; } }
.m-rsz-handle {
  position: relative;
  display: grid;
  place-items: center;
  height: 17px;
  cursor: row-resize;
  touch-action: none;
  user-select: none;
}
.m-rsz-handle::before { content: ""; position: absolute; left: 12px; right: 12px; top: 50%; height: 1px; background: var(--line); }
.m-rsz-grip {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 26px;
  height: 14px;
  border-radius: 4px;
  background: var(--bg-raise);
  border: 1px solid var(--line-strong);
  color: var(--ink-dim);
}
.m-rsz-handle:hover .m-rsz-grip { color: var(--ink); border-color: var(--ring); }
.m-inv-group .m-pagination { padding: 10px 0 0; }

.m-pagination { display: flex; align-items: center; justify-content: center; gap: 4px; padding: 18px 0 6px; }
.m-page {
  min-width: 32px;
  height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--ink);
  font: 400 13px/1 var(--font-sans);
  cursor: pointer;
  transition: background 150ms var(--ease-out);
}
.m-page:hover { background: var(--bg-raise); }
.m-page.active { border: 1px solid var(--line-strong); font-weight: 500; }
.m-page:disabled { opacity: .45; cursor: default; background: none; }
.m-page-nav { font-weight: 500; }
.m-page-ell { color: var(--ink-faint); padding: 0 2px; }
.m-full-link {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--m-accent);
  font: 500 12.5px/1 var(--font-sans);
  text-decoration: none;
}
.m-full-link:hover { text-decoration: underline; }
.m-members {
  list-style: none;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 10px;
  font: 400 12px/1.4 var(--font-mono);
  color: var(--ink-dim);
}

/* ── phone chrome over the overlays defined above (< 768 px) ── */
@media (max-width: 767px) {
  .m-about-dialog, .m-shortcuts, .m-export-dialog { z-index: 72; }
  .m-spotlight {
    bottom: 0;
    padding-top: calc(env(safe-area-inset-top, 0px) + 12px);
  }
  .m-spotlight ul {
    max-height: 44vh;
    max-height: min(44dvh, calc(var(--vv-h, 100dvh) - 180px));
  }
  /* 16px input font size prevents iOS Safari viewport auto-zoom on focus */
  .m-spotlight input,
  .m-inv-filter {
    font-size: 16px;
  }
  .m-menupop {
    max-height: calc(100dvh - var(--mobile-nav-height) - env(safe-area-inset-top, 0px) - 20px);
    overflow-y: auto;
  }
  .m-doc {
    padding: 18px 16px 32px;
  }
}

/* ── embed & modular UI chrome (minimal/kiosk) ── */
html[data-chrome="minimal"] {
  --topbar-height: 0px !important;
  --shell-padding: 0px !important;
  --card-radius: 0px !important;
  --frame-top: 0px !important;
  --frame-bottom: 0px !important;
  --frame-left: 0px !important;
  --frame-right: 0px !important;
  --frame-x: 0px !important;
}
html[data-chrome="minimal"] body {
  padding: 0 !important;
  margin: 0 !important;
  background: var(--bg) !important;
}
html[data-chrome="minimal"] #marrow-chrome,
html[data-chrome="minimal"] .m-main-column {
  margin: 0 !important;
  height: 100% !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  background: var(--bg) !important;
}
html[data-chrome="minimal"] .m-stage {
  inset: 0 !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
html[data-chrome="minimal"] .m-command-bar,
html[data-chrome="minimal"] .m-breadcrumbs,
html[data-chrome="minimal"] .m-backdrop,
html[data-chrome="minimal"] .m-watermark,
html[data-chrome="minimal"] .m-minimap,
html[data-chrome="minimal"] .m-sidebar,
html[data-chrome="minimal"] .m-sidebar-backdrop,
html[data-chrome="minimal"] .m-mobile-bar {
  display: none !important;
}

html[data-chrome="minimal"] .m-inspector:not([hidden]) {
  display: flex !important;
  border-left: 1px solid var(--line) !important;
  background: var(--panel) !important;
  z-index: 25;
}

@media (max-width: 767px) {
  html[data-chrome="minimal"] .m-inspector:not([hidden]) {
    position: fixed !important;
    inset: auto 0 0 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    max-height: 55% !important;
    border-left: none !important;
    border-top: 1px solid var(--line) !important;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0 !important;
    box-shadow: var(--shadow) !important;
  }
}

html[data-inspector="off"] .m-inspector { display: none !important; }
html[data-minimap="off"] .m-minimap { display: none !important; }
html[data-controls="off"] .m-controls { display: none !important; }
html[data-watermark="off"] .m-watermark { display: none !important; }

/* ── reduced motion: kill choreography and chrome slides ── */
@media (prefers-reduced-motion: reduce) {
  .m-enter-zone, .m-enter-node { animation: none !important; }
  .m-sidebar, .m-main-column, .m-breadcrumbs, .m-inspector, .m-spotlight-box,
  .m-about-box, .m-shortcuts-box, .m-controls, .m-minimap {
    transition: none !important;
    animation: none !important;
  }
}

/* ── blueprint static export chrome, sidebar VLAN filter & export dialog ── */
.m-blueprint-titleblock text, .m-blueprint-legend text, .m-blueprint-networks text {
  user-select: none;
}

.m-net-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.m-net-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border-radius: var(--radius);
  border: 1px solid transparent;
  background: none;
  color: var(--ink-dim);
  font: 400 13.5px/1.25 var(--font-sans);
  cursor: pointer;
  text-align: left;
  transition: background 150ms var(--ease-out), color 150ms var(--ease-out), border-color 150ms var(--ease-out);
}
.m-net-row:hover {
  background: var(--muted);
  color: var(--ink);
}
.m-net-row.active {
  background: var(--muted);
  border-color: var(--line-strong);
  color: var(--ink);
  font-weight: 500;
}
.m-net-main {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.m-net-cidr {
  font: 400 12px/1 var(--font-mono);
  font-style: normal;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
  flex: none;
}

.m-export-dialog {
  position: fixed;
  inset: 0;
  z-index: 68;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgb(0 0 0 / .36);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
}
.m-export-dialog[hidden] { display: none !important; }
.m-export-box {
  width: 100%;
  max-width: 368px;
  border-radius: var(--radius-lg);
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  color: var(--ink);
  overflow: hidden;
  animation: mPop 150ms var(--ease-out);
}
.m-export-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--line);
}
.m-export-head strong { font-size: 14px; font-weight: 600; }
.m-export-body { padding: 16px; display: flex; flex-direction: column; gap: 14px; }
.m-export-field { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.m-export-field[hidden] { display: none !important; }
.m-export-label { font-size: 13px; font-weight: 500; color: var(--ink); }
.m-export-checks {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}
.m-export-check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--ink);
  cursor: pointer;
  user-select: none;
}
.m-export-check[hidden] { display: none !important; }
.m-export-check input[type="checkbox"] {
  accent-color: var(--m-accent);
  cursor: pointer;
}
.m-export-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--line);
}
.m-export-btn-ghost, .m-export-btn-primary {
  height: 28px;
  padding: 0 12px;
  border-radius: var(--radius-xl);
  font: 500 13px/1 var(--font-sans);
  cursor: pointer;
  transition: opacity 150ms var(--ease-out), background 150ms var(--ease-out);
}
.m-export-btn-ghost {
  background: transparent;
  border: 1px solid var(--line);
  color: var(--ink);
}
.m-export-btn-ghost:hover { background: var(--muted); }
.m-export-btn-primary {
  background: var(--ink);
  border: 1px solid transparent;
  color: var(--bg);
}
.m-export-btn-primary:hover { opacity: .88; }

/* ── print ── */
@media print {
  @page { margin: 10mm; }
  .m-sidebar, .m-sidebar-backdrop, .m-command-bar, .m-breadcrumbs, .m-mobile-bar, .m-controls, .m-minimap,
  .m-inspector, .m-spotlight, .m-export-dialog, .m-tooltip, .m-backdrop, .m-watermark, .m-ctxmenu, .m-menupop,
  .m-inv-bar, .m-pagination, .m-rsz-v, .m-rsz-handle, dialog { display: none !important; }
  html, body { height: auto !important; overflow: visible !important; }
  body { display: block; padding: 0 !important; background: #fff !important; }
  #marrow-chrome, .m-main-column, .m-stage-body, .m-stage-wrap, .m-doc, .m-inv-scroll {
    display: block; height: auto !important; max-height: none !important; overflow: visible !important;
    margin: 0 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; padding: 0;
  }
  .m-doc-inner { max-width: none; }
  .m-stage-wrap, .m-stage { height: calc(100vh - 1px) !important; }
  .m-stage { position: static; inset: auto; border: none; box-shadow: none; background: #fff; break-inside: avoid; }
  .m-camera { transform: none !important; }
  .m-label, .m-portlabel { opacity: 1 !important; }
  .m-edge, .m-edge.m-flow { animation: none !important; }
}
`;

export const SITE_CSS = buildStylesheet();
