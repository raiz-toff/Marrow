import { createRedactor, type NetworkDef, type Redactor } from '@marrow/model';
import { Camera } from './camera.js';
import {
  cssSafe,
  edgeClasses,
  escapeHtml as html,
  hardwareDefsSvg,
  linkSemanticsWords,
  poeLabel,
  PORT_SIGNAL_HEX,
  renderDeviceHardwareView,
  renderLagBundleSvg,
  renderPatchCordSvg,
  resolveDevicePorts,
  type ResolvedDiagramPort,
} from '@marrow/visual';
import { CanvasEngine } from './canvas-engine.js';
import { devicePageIds, globalSearchDocs, loadData, type DataDevice, type DataLink, type DataTitleBlock, type EmbeddedData } from './data.js';
import {
  clampTo,
  containsPoint,
  drawnView,
  mapToWorld,
  viewInMap,
  worldInMap,
  type DrawnView,
  type MiniFrame,
} from './minimap-geometry.js';
import { closestHook, find, findAll, markHook, maybe, param, setParam } from './find.js';
import { readStored, writeStored } from './storage.js';
import { editHash, modularPairs, parseHash, parseModularParams, VIEW_KEYS, viewPairs, withPairs, type ViewState } from '../shared/hash.js';
import {
  applyModularParams,
  ATTR,
  EMBED,
  hookAttr,
  isEmbedMessage,
  readRoot,
  READY_FLAG,
  STAGE_ATTR,
  STAGE_HOOKS,
  storageKey,
  writeRoot,
  type Menu,
  type OneHook,
  type StorageName,
} from '../shared/page-contract.js';
import { searchDocs, type SearchDoc } from '../shared/search.js';

/** The interactive chrome. One chrome (inspector, spotlight, minimap, tooltip,
 *  themes, deep links, keyboard) over two render backends: the SVG DOM for
 *  hero-tier pages, the canvas engine for scale-tier pages. Every element it
 *  binds to is a page-contract hook (`find` / `findAll`) or a stage hook from
 *  @marrow/visual; classes it queries by name are ones it creates itself. */

const rootEl = (): HTMLElement => document.documentElement;
const rootPrefix = (): string => readRoot(rootEl(), 'root') ?? '';
const currentPage = (): string => readRoot(rootEl(), 'page') ?? 'index.html';
const inspectorOff = (): boolean => readRoot(rootEl(), 'inspector') === 'off';
const stored = (name: StorageName, dflt: string): string => readStored(name) ?? dflt;
/** Open the ⌘K command center through its own button, so open/close state stays in one place. */
const openPalette = (): void => findAll(document, 'search.open')[0]?.click();

function markReady(): void {
  (window as unknown as Record<string, unknown>)[READY_FLAG] = true;
  window.dispatchEvent(new CustomEvent(EMBED.ready));
}

type SheetSnap = 'closed' | 'peek' | 'half' | 'full';

function getSheetSnap(panel: HTMLElement): SheetSnap {
  const s = param(panel, 'sheet') ?? param(panel, 'sheetSnap');
  return s === 'peek' || s === 'half' || s === 'full' || s === 'closed' ? s : 'half';
}

function setSheetSnap(panel: HTMLElement, snap: SheetSnap): void {
  setParam(panel, 'sheet', snap);
  setParam(panel, 'sheetSnap', snap);
}

function setupViewportVars(): void {
  const vv = window.visualViewport;
  if (!vv) return;
  const sync = (): void => {
    if (vv.height > 0) rootEl().style.setProperty('--vv-h', `${Math.round(vv.height)}px`);
  };
  sync();
  vv.addEventListener('resize', sync);
}

interface Ctx {
  mode: 'svg' | 'canvas';
  data: EmbeddedData;
  camera: Camera;
  stage: HTMLElement;
  deviceById: Map<string, DataDevice>;
  linksByDevice: Map<string, DataLink[]>;
  neighborIds: Map<string, Set<string>>;
  /** svg mode only */
  svg?: SVGSVGElement;
  nodeEls: Map<string, SVGGElement>;
  edgeEls: Map<string, SVGPathElement>;
  /** canvas mode only */
  engine?: CanvasEngine;
  selected: string | undefined;
  compared?: string | undefined;
}

export function boot(): void {
  const data = loadData();
  setupViewportVars();

  if (data.kind === 'inventory') {
    // document page: chrome only
    setupTheme();
    const pages = setupSidebar(undefined);
    const search = setupSpotlight(undefined, data);
    setupMobileBar(undefined, { pages, search, menu: setupMenubar(undefined) });
    setupShortcutsDialog();
    setupAboutDialog();
    setupInventory();
    setupInventoryDetails(data);
    setupKioskLinks();
    markReady();
    return;
  }

  const stage = find(document, 'stage.root');
  const svg = stage.querySelector<SVGSVGElement>(STAGE_HOOKS.svg);
  const canvas = stage.querySelector<HTMLCanvasElement>(STAGE_HOOKS.canvas);
  if (!svg && !canvas) throw new Error('marrow: stage page without a diagram');

  const deviceById = new Map(data.devices.map((d) => [d.id, d]));
  const linksByDevice = new Map<string, DataLink[]>();
  const neighborIds = new Map<string, Set<string>>();
  for (const l of data.links) {
    for (const [a, b] of [
      [l.from.device, l.to.device],
      [l.to.device, l.from.device],
    ] as const) {
      (linksByDevice.get(a) ?? linksByDevice.set(a, []).get(a)!).push(l);
      (neighborIds.get(a) ?? neighborIds.set(a, new Set()).get(a)!).add(b);
    }
  }

  let sceneSize = { w: 1, h: 1 };
  let engine: CanvasEngine | undefined;
  const nodeEls = new Map<string, SVGGElement>();
  const edgeEls = new Map<string, SVGPathElement>();

  if (svg) {
    sceneSize = sceneSizeOf(svg);
    // class-qualified: port chips also carry data-node/data-edge and must
    // not shadow the real node groups / edge paths in these maps
    for (const el of svg.querySelectorAll<SVGGElement>(STAGE_HOOKS.node)) nodeEls.set(el.getAttribute(STAGE_ATTR.node)!, el);
    for (const el of svg.querySelectorAll<SVGPathElement>(STAGE_HOOKS.edge)) edgeEls.set(el.getAttribute(STAGE_ATTR.edge)!, el);
  }
  if (canvas) {
    const scene = data.scene;
    if (!scene) throw new Error('marrow: canvas page without embedded scene');
    engine = new CanvasEngine(canvas, stage, scene);
    sceneSize = scene.size;
  }

  let minimapSync: () => void = () => {};

  let hashSyncSoon: () => void = () => {};

  const cameraTarget = svg?.querySelector<SVGGElement>(STAGE_HOOKS.camera) ?? undefined;
  const camera = new Camera(
    cameraTarget ?? (document.createElementNS('http://www.w3.org/2000/svg', 'g') as SVGGElement),
    () => {
      const r = stage.getBoundingClientRect();
      return { w: r.width, h: r.height };
    },
    sceneSize,
    (s) => {
      writeRoot(rootEl(), 'zoom', s.k < 0.70 ? 'far' : s.k > 1.3 ? 'near' : 'mid');
      engine?.applyCamera(s);
      minimapSync();
      hashSyncSoon();
    },
    () => {
      const insets = { top: 0, right: 0, bottom: 0, left: 0 };
      const stageRect = stage.getBoundingClientRect();
      // The 52 px mobile header bar sits above .m-main-column on --bg-raise
      // (zero stage overlap when the bottom-sheet inspector is closed).
      const barRect = maybe(document, 'mobile.bar')?.getBoundingClientRect();
      if (barRect && barRect.width >= 1 && barRect.height >= 1 && barRect.bottom > stageRect.top && barRect.top < stageRect.bottom) {
        if (barRect.top <= stageRect.top) insets.top = Math.max(insets.top, barRect.bottom - stageRect.top);
        else insets.bottom = Math.max(insets.bottom, stageRect.bottom - barRect.top);
      }
      const inspector = find(document, 'inspector.panel');
      const snap = getSheetSnap(inspector);
      if (!inspector.hidden && snap !== 'closed') {
        if (window.innerWidth < 768) {
          // The in-card drawer occupies the bottom 50% of .m-stage-body inside the
          // 20px-curved .m-main-column card, leaving the top 50% open for the diagram.
          insets.bottom = Math.max(insets.bottom, Math.round(stageRect.height * 0.5));
        }
      }
      // the corner HUD (zoom controls + minimap) floats over the stage: keep
      // the view clear of it, on whichever side costs the fit less zoom
      const hud = hudCorner(stageRect);
      if (hud) {
        const right = Math.max(0, stageRect.right - hud.left - insets.right);
        const bottom = Math.max(0, stageRect.bottom - hud.top - insets.bottom);
        const k = (r: number, b: number): number =>
          Math.min(
            (stageRect.width - insets.left - insets.right - r) / sceneSize.w,
            (stageRect.height - insets.top - insets.bottom - b) / sceneSize.h,
          );
        if (k(right, 0) >= k(0, bottom)) insets.right += right;
        else insets.bottom += bottom;
      }
      return insets;
    },
  );

  const ctx: Ctx = {
    mode: engine ? 'canvas' : 'svg',
    data,
    camera,
    stage,
    deviceById,
    linksByDevice,
    neighborIds,
    nodeEls,
    edgeEls,
    selected: undefined,
  };
  if (svg) ctx.svg = svg;
  if (engine) ctx.engine = engine;

  setupPanZoom(ctx, stage);
  if (ctx.mode === 'svg') {
    setupSvgPointer(ctx);
  } else {
    setupCanvasPointer(ctx);
  }
  setupInspector(ctx);
  registerYamlTabs(data);
  exposePublicApi(ctx);
  const search = setupSpotlight(ctx, data);
  setupControls(ctx);
  setupTheme();
  setupKeyboard(ctx);
  setupContextMenu(ctx);
  const menu = setupMenubar(ctx);
  setupShortcutsDialog();
  setupAboutDialog();
  setupExportDialog(ctx);
  setupNetworkFilter(ctx);
  minimapSync = setupMinimap(ctx);
  setupMobileBar(ctx, { pages: setupSidebar(ctx), search, menu });
  setupClickAway(ctx);
  hashSyncSoon = setupHash(ctx);
  syncModularParams(ctx);
  addEventListener('hashchange', () => syncModularParams(ctx));
  setupKioskLinks();
  // the inspector changes the visible area without moving the camera
  for (const evt of ['select', 'deselect']) onEvent(evt, () => requestAnimationFrame(() => minimapSync()));
  if (svg) setupPrintFit(svg, sceneSize);

  // re-apply persisted view settings — the ⌘K palette reads AND writes these,
  // so what it displays must be what the page is actually doing
  for (const key of ['labels', 'ports', 'motion', 'minimap'] as const) {
    if (key === 'minimap' && readRoot(rootEl(), 'minimap') === 'off') continue;
    const storedValue = readStored(key);
    if (storedValue !== null) applySetting(ctx, key, storedValue);
    else if (key === 'labels' && (data.profile === 'homelab' || data.profile === 'wan-lab')) applySetting(ctx, 'labels', 'on');
    else if (key === 'ports' && data.profile === 'wan-lab') applySetting(ctx, 'ports', 'on');
  }

  // Entrance: fit to page on all layouts on load and refresh.
  const navEntry = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
  const isReload = navEntry?.type === 'reload' || (performance as any).navigation?.type === 1;

  // a reload starts from the page's own view, but keeps kiosk / embed flags
  if (isReload) replaceHash(editHash(location.hash, VIEW_KEYS, []));

  const initial = parseHash(location.hash);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (initial.camera) {
    // deep link to a view: `c=` is the world point at the centre, and the zoom
    camera.set({ k: initial.camera.k });
    camera.centerOn(initial.camera.x, initial.camera.y);
    cameraInHash = true;
  } else {
    camera.fit(false);
    if (!reduced) setTimeout(() => camera.fit(true), 120);
  }

  if (typeof ResizeObserver !== 'undefined') {
    let lastW = stage.clientWidth;
    let lastH = stage.clientHeight;
    let refit: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      const nw = stage.clientWidth;
      const nh = stage.clientHeight;
      if (nw === 0 || nh === 0) return;
      if (nw === lastW && nh === lastH) return;
      const changed = Math.abs(nw - lastW) > 4 || Math.abs(nh - lastH) > 4;
      lastW = nw;
      lastH = nh;
      if (ctx.selected && window.innerWidth < 768) {
        const b = nodeWorldBox(ctx, ctx.selected);
        if (b) {
          ctx.camera.reCenter(b, false);
        }
      } else if (ctx.selected) {
        positionInspectorPopover(ctx);
      } else if (changed && ctx.camera.atFit()) {
        // nothing selected and no pan or zoom since the last fit: a window
        // or an embedding iframe that resizes refits
        clearTimeout(refit);
        refit = setTimeout(() => ctx.camera.fit(false), 120);
      }
      minimapSync();
    });
    ro.observe(stage);
  } else {
    window.addEventListener('resize', () => {
      if (!ctx.selected && ctx.camera.atFit()) ctx.camera.fit(false);
    });
  }
  const wanted = !isReload ? (initial.device ?? data.hero) : undefined;
  if (wanted !== undefined) {
    const resolved = resolveNodeFor(ctx, wanted);
    if (resolved !== undefined) selectDevice(ctx, resolved, false);
  }
  // after the entrance, camera moves are the viewer's: deep-link them
  const settle = (): void => {
    rootEl().classList.add('settled');
    cameraInHash = true;
  };
  setTimeout(settle, reduced ? 0 : 1900);
  addEventListener('pointerdown', settle, { once: true });

  if (document.fonts?.ready) {
    document.fonts.ready
      .then(() => requestAnimationFrame(() => markReady()))
      .catch(() => markReady());
  } else {
    requestAnimationFrame(() => markReady());
  }
}

// ─── backend-neutral node operations ────────────────────────────────────────

/** Scene size a hero-tier svg carries in `data-w` / `data-h`. */
function sceneSizeOf(svg: SVGSVGElement, fallback = 1): { w: number; h: number } {
  return {
    w: Number(svg.getAttribute(STAGE_ATTR.w)) || fallback,
    h: Number(svg.getAttribute(STAGE_ATTR.h)) || fallback,
  };
}

function hasNode(ctx: Ctx, id: string): boolean {
  return ctx.mode === 'svg' ? ctx.nodeEls.has(id) : ctx.engine!.nodeBox(id) !== undefined;
}

function nodeWorldBox(ctx: Ctx, id: string): { x: number; y: number; w: number; h: number } | undefined {
  if (ctx.mode === 'canvas') return ctx.engine!.nodeBox(id);
  const el = ctx.nodeEls.get(id);
  if (!el) return undefined;
  const b = (el as SVGGraphicsElement).getBBox();
  return { x: b.x, y: b.y, w: b.width, h: b.height };
}

function linkWorldBox(ctx: Ctx, link: DataLink): { x: number; y: number; w: number; h: number } | undefined {
  if (ctx.mode === 'svg') {
    const el = ctx.edgeEls.get(link.id);
    if (el) {
      try {
        const b = (el as SVGGraphicsElement).getBBox();
        if (b && (b.width > 0 || b.height > 0)) {
          return {
            x: b.x,
            y: b.y,
            w: Math.max(b.width, 40),
            h: Math.max(b.height, 40),
          };
        }
      } catch {
        // Fallback below
      }
    }
  }
  const b1 = nodeWorldBox(ctx, link.from.device);
  const b2 = nodeWorldBox(ctx, link.to.device);
  if (!b1 && !b2) return undefined;
  if (!b1) return b2;
  if (!b2) return b1;
  const minX = Math.min(b1.x, b2.x);
  const minY = Math.min(b1.y, b2.y);
  const maxX = Math.max(b1.x + b1.w, b2.x + b2.w);
  const maxY = Math.max(b1.y + b1.h, b2.y + b2.h);
  return {
    x: minX,
    y: minY,
    w: Math.max(maxX - minX, 40),
    h: Math.max(maxY - minY, 40),
  };
}

function applyFocus(ctx: Ctx, id: string): void {
  const focusIds = [id, ...(ctx.compared && ctx.compared !== id ? [ctx.compared] : [])];
  if (ctx.mode === 'canvas') {
    const edges = new Set<string>();
    const adjacent = new Set<string>();
    for (const fid of focusIds) {
      for (const l of ctx.linksByDevice.get(fid) ?? []) edges.add(l.id);
      for (const nb of ctx.neighborIds.get(fid) ?? []) adjacent.add(nb);
    }
    ctx.engine!.setFocus({ focus: id, adjacent, edges });
    return;
  }
  clearFocus(ctx);
  for (const fid of focusIds) {
    ctx.nodeEls.get(fid)?.classList.add('is-focus');
    for (const nb of ctx.neighborIds.get(fid) ?? []) ctx.nodeEls.get(nb)?.classList.add('is-adj');
    for (const l of ctx.linksByDevice.get(fid) ?? []) {
      ctx.edgeEls.get(l.id)?.classList.add('is-path');
      setChipsHot(ctx, l.id, true);
    }
  }
}

/** Reveal/hide the port chips belonging to one edge (progressive disclosure). */
function setChipsHot(ctx: Ctx, edgeId: string, hot: boolean): void {
  const sel = `${STAGE_HOOKS.portChip}[${STAGE_ATTR.edge}="${CSS.escape(edgeId)}"]`;
  for (const chip of ctx.svg!.querySelectorAll(sel)) chip.classList.toggle('is-hot', hot);
}

function clearFocus(ctx: Ctx): void {
  if (ctx.mode === 'canvas') {
    ctx.engine!.setFocus(undefined);
    return;
  }
  for (const el of ctx.svg!.querySelectorAll('.is-focus, .is-adj, .is-path, .is-hot')) {
    el.classList.remove('is-focus', 'is-adj', 'is-path', 'is-hot');
  }
}

function markSelected(ctx: Ctx, id: string | undefined, secondId?: string | undefined): void {
  if (ctx.mode === 'canvas') {
    ctx.engine!.setSelected(id);
    return;
  }
  for (const el of ctx.svg!.querySelectorAll('.is-selected')) el.classList.remove('is-selected');
  if (id !== undefined) ctx.nodeEls.get(id)?.classList.add('is-selected');
  if (secondId !== undefined) ctx.nodeEls.get(secondId)?.classList.add('is-selected');
}

/** A device id, or the stack node standing in for it on this page. */
function resolveNodeFor(ctx: Ctx, id: string): string | undefined {
  if (hasNode(ctx, id)) return id;
  const stack = ctx.data.devices.find((d) => d.stack?.members.includes(id));
  return stack !== undefined && hasNode(ctx, stack.id) ? stack.id : undefined;
}

// ─── pan / zoom ─────────────────────────────────────────────────────────────

let lastStagePanMoved = false;

function setupPanZoom(ctx: Ctx, stage: HTMLElement): void {
  stage.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      const rect = stage.getBoundingClientRect();
      ctx.camera.zoomAt(ev.clientX - rect.left, ev.clientY - rect.top, Math.exp(-ev.deltaY * 0.0016));
    },
    { passive: false },
  );

  const pointers = new Map<number, { x: number; y: number }>();
  let initialPinchDist = 0;
  let moved = false;
  let panCollapsedSheet = false;
  // touch double-tap on empty stage zooms ×1.6 at the tap (pinch does the rest)
  let lastTap = { t: -Infinity, x: 0, y: 0 };
  const tapped = (ev: PointerEvent): void => {
    if (ev.pointerType !== 'touch') return;
    if (ev.timeStamp - lastTap.t < 320 && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < 30) {
      const rect = stage.getBoundingClientRect();
      ctx.camera.zoomAt(ev.clientX - rect.left, ev.clientY - rect.top, 1.6);
      lastTap.t = -Infinity;
    } else lastTap = { t: ev.timeStamp, x: ev.clientX, y: ev.clientY };
  };

  stage.addEventListener('pointerdown', (ev) => {
    lastStagePanMoved = false;
    if (ctx.mode === 'svg' && (ev.target as Element).closest(`${STAGE_HOOKS.node}, ${STAGE_HOOKS.edgeBound}`)) return;
    if (ctx.mode === 'canvas' && hitNode(ctx, ev)) return;
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    stage.setPointerCapture?.(ev.pointerId);
    stage.classList.add('m-grabbing');
    moved = false;
    panCollapsedSheet = false;

    if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      if (pts[0] && pts[1]) {
        initialPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    }
  });

  stage.addEventListener('pointermove', (ev) => {
    if (!pointers.has(ev.pointerId)) return;
    const prev = pointers.get(ev.pointerId)!;
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

    if (pointers.size === 1) {
      const dx = ev.clientX - prev.x;
      const dy = ev.clientY - prev.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) {
        moved = true;
        lastStagePanMoved = true;
      }
      ctx.camera.panBy(dx, dy);
    } else if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      if (pts[0] && pts[1]) {
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (initialPinchDist > 0 && dist > 0) {
          moved = true;
          lastStagePanMoved = true;
          const factor = dist / initialPinchDist;
          const rect = stage.getBoundingClientRect();
          const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
          const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
          ctx.camera.zoomAt(midX, midY, factor);
          initialPinchDist = dist;
        }
      }
    }
  });

  const stop = (ev: PointerEvent): void => {
    const wasPointer = pointers.has(ev.pointerId);
    pointers.delete(ev.pointerId);
    if (pointers.size === 0) {
      if (wasPointer && !moved && ev.type === 'pointerup') tapped(ev);
      if (wasPointer && !moved && ctx.mode === 'canvas' && !hitNode(ctx, ev)) deselect(ctx);
      stage.classList.remove('m-grabbing');
      initialPinchDist = 0;
    } else if (pointers.size === 1) {
      initialPinchDist = 0;
    }
  };

  stage.addEventListener('pointerup', stop);
  stage.addEventListener('pointercancel', stop);
}

// ─── pointer wiring per backend ─────────────────────────────────────────────

function setupSvgPointer(ctx: Ctx): void {
  const root = rootEl();
  ctx.svg!.addEventListener('pointerover', (ev) => {
    const nodeEl = (ev.target as Element).closest<SVGGElement>(STAGE_HOOKS.node);
    if (!nodeEl) return;
    applyFocus(ctx, nodeEl.getAttribute(STAGE_ATTR.node)!);
    root.classList.add('focus-mode');
  });
  ctx.svg!.addEventListener('pointerout', (ev) => {
    if (!(ev.target as Element).closest(STAGE_HOOKS.node)) return;
    root.classList.remove('focus-mode');
    clearFocus(ctx);
    if (ctx.selected) applyFocus(ctx, ctx.selected);
  });
  ctx.svg!.addEventListener('click', (ev) => {
    if (lastStagePanMoved) {
      lastStagePanMoved = false;
      return;
    }
    const nodeEl = (ev.target as Element).closest<SVGGElement>(STAGE_HOOKS.node);
    if (nodeEl) {
      const href = nodeEl.getAttribute(STAGE_ATTR.href);
      if (href !== null) {
        go(rootPrefix() + href);
        return;
      }
      selectDevice(ctx, nodeEl.getAttribute(STAGE_ATTR.node)!, window.innerWidth < 768, ev.shiftKey);
      return;
    }
    const edgeEl = (ev.target as Element).closest<SVGElement>(STAGE_HOOKS.edgeBound);
    if (edgeEl && !inspectorOff()) {
      const edgeId = edgeEl.getAttribute(STAGE_ATTR.edge);
      const link = ctx.data.links.find((l) => l.id === edgeId);
      if (link) {
        selectLink(ctx, link);
        return;
      }
    }
    deselect(ctx);
  });
  // hovering an edge reveals its port chips even when the toggle is off
  ctx.svg!.addEventListener('pointerover', (ev) => {
    const edgeEl = (ev.target as Element).closest<SVGElement>(STAGE_HOOKS.edgeBound);
    if (edgeEl) setChipsHot(ctx, edgeEl.getAttribute(STAGE_ATTR.edge)!, true);
  });
  ctx.svg!.addEventListener('pointerout', (ev) => {
    const edgeEl = (ev.target as Element).closest<SVGElement>(STAGE_HOOKS.edgeBound);
    if (!edgeEl) return;
    const edgeId = edgeEl.getAttribute(STAGE_ATTR.edge)!;
    const edgePath = ctx.edgeEls.get(edgeId);
    if (edgePath && edgePath.classList.contains('is-path')) return;
    setChipsHot(ctx, edgeId, false);
  });
  setupTooltipSvg(ctx);
}

function toWorld(ctx: Ctx, ev: PointerEvent | MouseEvent): { x: number; y: number } {
  const rect = ctx.stage.getBoundingClientRect();
  const cam = ctx.camera.get();
  return { x: (ev.clientX - rect.left - cam.x) / cam.k, y: (ev.clientY - rect.top - cam.y) / cam.k };
}

function hitNode(ctx: Ctx, ev: PointerEvent | MouseEvent): ReturnType<CanvasEngine['nodeAt']> {
  const w = toWorld(ctx, ev);
  return ctx.engine!.nodeAt(w.x, w.y);
}

function setupCanvasPointer(ctx: Ctx): void {
  const root = rootEl();
  const tip = find(document, 'stage.tooltip');
  let hovered: string | undefined;
  ctx.stage.addEventListener('pointermove', (ev) => {
    const node = hitNode(ctx, ev);
    if (node?.id !== hovered) {
      hovered = node?.id;
      if (node) {
        applyFocus(ctx, node.id);
        root.classList.add('focus-mode');
        ctx.stage.style.cursor = 'pointer';
      } else {
        root.classList.remove('focus-mode');
        clearFocus(ctx);
        if (ctx.selected) applyFocus(ctx, ctx.selected);
        ctx.stage.style.cursor = '';
      }
    }
    if (!node) {
      const w = toWorld(ctx, ev);
      const cam = ctx.camera.get();
      const edge = ctx.engine!.edgeAt(w.x, w.y, 8 / cam.k);
      if (edge) {
        const from = ctx.deviceById.get(edge.from.node)?.name ?? edge.from.node;
        const to = ctx.deviceById.get(edge.to.node)?.name ?? edge.to.node;
        const meta = [edge.from.port, edge.to.port, edge.speed, edge.kind, ...linkSemanticsWords(edge)]
          .filter(Boolean)
          .join(' · ');
        tip.innerHTML = `<strong>${html(from)} ↔ ${html(to)}</strong>${meta ? `<span>${html(meta)}</span>` : ''}`;
        const rect = ctx.stage.getBoundingClientRect();
        tip.style.left = `${ev.clientX - rect.left + 14}px`;
        tip.style.top = `${ev.clientY - rect.top + 14}px`;
        tip.hidden = false;
        return;
      }
    }
    tip.hidden = true;
  });
  ctx.stage.addEventListener('click', (ev) => {
    if (lastStagePanMoved) {
      lastStagePanMoved = false;
      return;
    }
    const node = hitNode(ctx, ev);
    if (node) {
      if (node.href !== undefined) {
        go(rootPrefix() + node.href);
        return;
      }
      selectDevice(ctx, node.id, window.innerWidth < 768, ev.shiftKey);
      return;
    }
    const w = toWorld(ctx, ev);
    const cam = ctx.camera.get();
    const edge = ctx.engine!.edgeAt(w.x, w.y, 8 / cam.k);
    if (edge && !inspectorOff()) {
      const link = ctx.data.links.find((l) => l.id === edge.id);
      if (link) {
        selectLink(ctx, link);
        return;
      }
    }
    deselect(ctx);
  });
  ctx.stage.addEventListener('pointerleave', () => {
    tip.hidden = true;
  });
}

// ─── selection + inspector ──────────────────────────────────────────────────

export interface InspectorTabDef {
  id: string;
  label: string;
  target?: 'device' | 'edge' | 'both';
  order?: number;
  visible?: (item: DataDevice | DataLink, ctx?: Ctx) => boolean;
  render: (
    item: DataDevice | DataLink,
    container: HTMLElement,
    ctx?: Ctx,
  ) => void | (() => void);
}

interface TabInstance {
  id: string;
  label: string;
  render?: (container: HTMLElement) => void | (() => void);
}

let activeCtx: Ctx | undefined;
/** Whether the hash carries the camera (`c=`): once the viewer may have moved it, or when the URL arrived with one. */
let cameraInHash = false;
let activeMaps: DeviceMaps | undefined;
let activeGoto: ((id: string) => void) | undefined;
const customTabsRegistry = new Map<string, InspectorTabDef>();
let currentActiveCleanup: (() => void) | void = undefined;
let secondaryActiveCleanup: (() => void) | void = undefined;
let currentInspectedItem: { type: 'device' | 'edge'; item: DataDevice | DataLink } | null = null;
let currentTabsList: TabInstance[] = [];
let primaryPinned = false;
let secondaryPinned = false;
let splitDir: 'horizontal' | 'vertical' = 'vertical';
let inspectorOuterResizer: HTMLElement | undefined;
let syncSplitControls: (() => void) | undefined;
let mountSecondarySlot: ((maps: DeviceMaps, d: DataDevice, onGoto: (id: string) => void) => void) | undefined;
let unmountSecondarySlot: (() => void) | undefined;
const eventHooks: { [key: string]: Array<(...args: any[]) => void> } = {};

function emitEvent(evt: string, ...args: any[]): void {
  const list = eventHooks[evt];
  if (list) {
    for (const fn of list) {
      try {
        fn(...args);
      } catch (e) {
        console.error(e);
      }
    }
  }
}

function onEvent(evt: string, cb: (...args: any[]) => void): () => void {
  let list = eventHooks[evt];
  if (!list) {
    list = [];
    eventHooks[evt] = list;
  }
  list.push(cb);
  return () => {
    const arr = eventHooks[evt];
    if (arr) {
      const idx = arr.indexOf(cb);
      if (idx !== -1) arr.splice(idx, 1);
    }
  };
}

function refreshInspector(): void {
  if (!currentInspectedItem || !activeMaps || !activeGoto) return;
  if (currentInspectedItem.type === 'device') {
    fillInspector(activeMaps, currentInspectedItem.item as DataDevice, activeGoto);
  } else {
    fillLinkInspector(activeMaps, currentInspectedItem.item as DataLink, activeGoto);
  }
}

function registerYamlTabs(data: EmbeddedData): void {
  if (!data.inspector?.tabs) return;
  for (const tab of data.inspector.tabs) {
    customTabsRegistry.set(tab.id, {
      id: tab.id,
      label: tab.label,
      target: tab.target ?? 'device',
      order: 50,
      visible: (item) => {
        if (tab.field) {
          const v =
            (item as any)[tab.field] ??
            (item as any).customFields?.[tab.field] ??
            (item as any).sections?.[tab.field];
          return v !== undefined && v !== null && v !== '';
        }
        if (tab.fields && tab.fields.length > 0) {
          return tab.fields.some((f) => {
            const v =
              (item as any)[f] ??
              (item as any).customFields?.[f] ??
              (item as any).sections?.[f];
            return v !== undefined && v !== null && v !== '';
          });
        }
        return true;
      },
      render: (item, container) => {
        if (tab.field) {
          const v =
            (item as any)[tab.field] ??
            (item as any).customFields?.[tab.field] ??
            (item as any).sections?.[tab.field];
          container.innerHTML = renderCustomSection(tab.label, v);
        } else if (tab.fields && tab.fields.length > 0) {
          const obj: Record<string, unknown> = {};
          for (const f of tab.fields) {
            const v =
              (item as any)[f] ??
              (item as any).customFields?.[f] ??
              (item as any).sections?.[f];
            if (v !== undefined) obj[f] = v;
          }
          container.innerHTML = renderCustomSection(tab.label, obj);
        } else {
          const v =
            (item as any)[tab.id] ??
            (item as any).customFields?.[tab.id] ??
            (item as any).sections?.[tab.id];
          container.innerHTML = renderCustomSection(tab.label, v);
        }
      },
    });
  }
}

function exposePublicApi(ctx?: Ctx): void {
  if (ctx) activeCtx = ctx;
  (window as any).marrow = {
    inspector: {
      registerTab(def: InspectorTabDef): () => void {
        customTabsRegistry.set(def.id, def);
        refreshInspector();
        return () => {
          customTabsRegistry.delete(def.id);
          refreshInspector();
        };
      },
      activateTab(tabId: string): void {
        activateInspectorTab(find(document, 'inspector.panel'), tabId);
      },
      getTabs(): InspectorTabDef[] {
        return Array.from(customTabsRegistry.values());
      },
    },
    getSelected() {
      return currentInspectedItem;
    },
    selectDevice(id: string, fly = true) {
      if (activeCtx) selectDevice(activeCtx, id, fly);
    },
    selectLink(id: string) {
      if (activeCtx) {
        const link = activeCtx.data.links.find((l) => l.id === id);
        if (link) selectLink(activeCtx, link);
      }
    },
    deselect() {
      deselect(activeCtx);
    },
    openAbout() {
      openAboutDialog(activeCtx);
    },
    on: onEvent,
  };
}

function openSecondaryDevice(ctx: Ctx, device: DataDevice): void {
  ctx.compared = device.id;
  markSelected(ctx, ctx.selected, ctx.compared);
  rootEl().classList.add('has-selection');
  if (ctx.selected) applyFocus(ctx, ctx.selected);
  mountSecondarySlot?.(
    { deviceById: ctx.deviceById, linksByDevice: ctx.linksByDevice, devicePages: devicePageIds(ctx.data) },
    device,
    (nextId) => {
      const resolved = resolveNodeFor(ctx, nextId);
      if (resolved !== undefined) selectDevice(ctx, resolved, false, false);
    },
  );
  syncSplitControls?.();
  emitEvent('select', { type: 'device', item: device });
}

function openPrimaryDevice(ctx: Ctx, device: DataDevice, fly: boolean): void {
  ctx.selected = device.id;
  currentInspectedItem = { type: 'device', item: device };
  markSelected(ctx, device.id, ctx.compared);
  rootEl().classList.add('has-selection');
  applyFocus(ctx, device.id);
  renderInspector(ctx, device);
  syncSplitControls?.();
  if (fly) {
    const b = nodeWorldBox(ctx, device.id);
    if (b) ctx.camera.flyTo(b);
  } else if (window.innerWidth >= 768) {
    nudgeClearOfHudCard(ctx, nodeWorldBox(ctx, device.id));
  }
  syncHash(ctx);
  emitEvent('select', currentInspectedItem);
}

/** Close ONLY the primary (Slot 1) pane — even if it was pinned — promoting Slot 2 if open. */
function closePrimaryDevice(ctx: Ctx): void {
  if (ctx.compared) {
    const promotedId = ctx.compared;
    const promotedPinned = secondaryPinned;
    const promotedDev = ctx.deviceById.get(promotedId);
    secondaryPinned = false;
    clearSecondaryDevice(ctx);
    primaryPinned = promotedPinned;
    if (promotedDev) {
      openPrimaryDevice(ctx, promotedDev, false);
      return;
    }
  }
  deselect(ctx);
}

function selectDevice(ctx: Ctx, id: string, fly = true, compare = false): void {
  activeCtx = ctx;
  const device = ctx.deviceById.get(id);
  if (!device || !hasNode(ctx, id)) return;

  const canSplit = window.innerWidth >= 768 && !inspectorOff();

  // Clicking an already-open device: Shift+click removes that pane; normal click keeps it open
  if (canSplit && ctx.selected === id) {
    if (compare) {
      closePrimaryDevice(ctx);
      return;
    }
    openPrimaryDevice(ctx, device, fly);
    return;
  }
  if (canSplit && ctx.compared === id) {
    if (compare) {
      clearSecondaryDevice(ctx);
    }
    return;
  }

  // 1 device currently open:
  if (canSplit && ctx.selected && !ctx.compared) {
    if (compare || primaryPinned) {
      secondaryPinned = false;
      openSecondaryDevice(ctx, device);
      return;
    }
    primaryPinned = false;
    openPrimaryDevice(ctx, device, fly);
    return;
  }

  // 2 devices currently open ([selected, compared]):
  if (canSplit && ctx.selected && ctx.compared) {
    if (primaryPinned && !secondaryPinned) {
      // Slot 1 is pinned, Slot 2 is free -> replace Slot 2
      openSecondaryDevice(ctx, device);
      return;
    }
    if (!primaryPinned && secondaryPinned) {
      // Slot 2 is pinned, Slot 1 is free -> replace Slot 1 while keeping Slot 2!
      openPrimaryDevice(ctx, device, fly);
      return;
    }
    if (compare || (primaryPinned && secondaryPinned)) {
      // Explicit Shift+click / Compare or both pinned -> replace Slot 2 (unpinning Slot 2)
      secondaryPinned = false;
      openSecondaryDevice(ctx, device);
      return;
    }
    // Neither pane is pinned and normal click -> collapse split back to single device
    clearSecondaryDevice(ctx);
    primaryPinned = false;
    openPrimaryDevice(ctx, device, fly);
    return;
  }

  // No device open yet (or mobile < 768px):
  primaryPinned = false;
  secondaryPinned = false;
  if (ctx.compared) clearSecondaryDevice(ctx);
  openPrimaryDevice(ctx, device, fly);
}

function clearSecondaryDevice(ctx?: Ctx): void {
  secondaryPinned = false;
  if (secondaryActiveCleanup) {
    try {
      secondaryActiveCleanup();
    } catch (e) {
      console.error(e);
    }
    secondaryActiveCleanup = undefined;
  }
  if (ctx) {
    ctx.compared = undefined;
    markSelected(ctx, ctx.selected, undefined);
    if (ctx.selected) applyFocus(ctx, ctx.selected);
  }
  unmountSecondarySlot?.();
  syncSplitControls?.();
}

let activeDrawerClosingTimer: ReturnType<typeof setTimeout> | undefined;

function closeMobileDrawerAnimated(ctx?: Ctx): void {
  const panel = find(document, 'inspector.panel');
  if (window.innerWidth >= 768 || panel.hidden) {
    deselect(ctx);
    return;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    deselect(ctx);
    return;
  }
  panel.classList.remove('is-dragging');
  panel.classList.add('is-closing');
  panel.style.height = '';
  panel.style.transform = '';
  clearTimeout(activeDrawerClosingTimer);
  activeDrawerClosingTimer = setTimeout(() => {
    panel.classList.remove('is-closing');
    deselect(ctx);
  }, 240);
}

function deselect(ctx?: Ctx): void {
  clearTimeout(activeDrawerClosingTimer);
  primaryPinned = false;
  secondaryPinned = false;
  clearSecondaryDevice(ctx);
  if (ctx) {
    ctx.selected = undefined;
    ctx.compared = undefined;
    markSelected(ctx, undefined);
    clearFocus(ctx);
    syncHash(ctx);
  }
  rootEl().classList.remove('has-selection');
  if (currentActiveCleanup) {
    try {
      currentActiveCleanup();
    } catch (e) {
      console.error(e);
    }
    currentActiveCleanup = undefined;
  }
  currentInspectedItem = null;
  const panel = find(document, 'inspector.panel');
  panel.hidden = true;
  panel.style.height = '';
  panel.style.transform = '';
  panel.style.left = '';
  panel.style.top = '';
  panel.classList.remove('is-dragging', 'is-closing');
  setSheetSnap(panel, 'closed');
  find(document, 'chrome.root').style.setProperty('--inspector-offset', '0px');
  emitEvent('deselect');
}

function selectLink(ctx: Ctx, link: DataLink, fly = true): void {
  activeCtx = ctx;
  primaryPinned = false;
  secondaryPinned = false;
  clearSecondaryDevice(ctx);
  currentInspectedItem = { type: 'edge', item: link };
  clearFocus(ctx);
  ctx.selected = undefined;
  rootEl().classList.add('has-selection');
  ctx.edgeEls.get(link.id)?.classList.add('is-path');
  setChipsHot(ctx, link.id, true);
  ctx.nodeEls.get(link.from.device)?.classList.add('is-adj');
  ctx.nodeEls.get(link.to.device)?.classList.add('is-adj');
  if (ctx.mode === 'canvas' && ctx.engine) {
    ctx.engine.setFocus({
      focus: link.from.device,
      adjacent: new Set([link.to.device]),
      edges: new Set([link.id]),
    });
  }
  fillLinkInspector(
    { deviceById: ctx.deviceById, linksByDevice: ctx.linksByDevice, devicePages: devicePageIds(ctx.data) },
    link,
    (id) => selectDevice(ctx, id, false),
  );
  if (fly && window.innerWidth < 768) {
    const b = linkWorldBox(ctx, link);
    if (b) ctx.camera.flyTo(b);
  }
  emitEvent('select', currentInspectedItem);
}

/**
 * Click-away: with a device open, a tap/click outside the stage and outside
 * active chrome panels dismisses it. Stage taps (without pan) are handled by
 * the stage's own click/pointerup handlers so panning never closes the drawer.
 */
function setupClickAway(ctx: Ctx): void {
  document.addEventListener('pointerdown', (ev) => {
    if (ctx.selected === undefined && !currentInspectedItem) return;
    const target = ev.target as Element;
    if (
      ctx.stage.contains(target) ||
      inspectorOuterResizer?.contains(target) ||
      target.closest('.m-ctx-item') ||
      document.querySelector('.m-menupop')?.contains(target) ||
      closestHook(
        target,
        'inspector.panel',
        'camera.controls',
        'minimap.root',
        'spotlight.root',
        'sidebar.panel',
        'chrome.commandBar',
        'mobile.bar',
        'about.dialog',
        'shortcuts.dialog',
        'export.dialog',
      )
    )
      return;
    deselect(ctx);
  });
}

/** Device detail maps shared by the diagram inspector and the inventory drawer. */
interface DeviceMaps {
  deviceById: Map<string, DataDevice>;
  linksByDevice: Map<string, DataLink[]>;
  devicePages: string[];
}

function renderInspector(ctx: Ctx, d: DataDevice): void {
  if (inspectorOff()) return;
  fillInspector(
    { deviceById: ctx.deviceById, linksByDevice: ctx.linksByDevice, devicePages: devicePageIds(ctx.data) },
    d,
    (id) => {
      const resolved = resolveNodeFor(ctx, id);
      if (resolved !== undefined) selectDevice(ctx, resolved);
    },
  );
}

function renderInlineMd(text: string): string {
  return html(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

function renderMarkdownTable(md: string): string {
  const lines = md.trim().split('\n').map((l) => l.trim()).filter(Boolean);
  const headerLine = lines[0];
  const sepLine = lines[1];
  if (headerLine && sepLine && headerLine.startsWith('|') && headerLine.endsWith('|')) {
    const isSep = /^\|[\s\-:|]+\|$/.test(sepLine);
    const dataLines = isSep ? lines.slice(2) : lines.slice(1);
    const splitCells = (line: string): string[] =>
      line.slice(1, -1).split('|').map((c) => c.trim());

    const headers = splitCells(headerLine);
    const rows = dataLines.filter((l) => l.startsWith('|')).map(splitCells);

    const thead = `<thead><tr>${headers.map((hdr) => `<th>${renderInlineMd(hdr)}</th>`).join('')}</tr></thead>`;
    const tbody = `<tbody>${rows
      .map(
        (row) =>
          `<tr>${row.map((cell) => `<td>${renderInlineMd(cell)}</td>`).join('')}</tr>`,
      )
      .join('')}</tbody>`;
    return `<div class="m-table-wrap"><table class="m-table">${thead}${tbody}</table></div>`;
  }
  return `<div class="m-note">${renderInlineMd(md)}</div>`;
}

function renderCustomSection(title: string, content: unknown): string {
  if (content === null || content === undefined) return '';
  let inner = '';

  if (Array.isArray(content)) {
    if (content.length === 0) return '';
    const first = content[0];
    if (typeof first === 'object' && first !== null) {
      const keys = Object.keys(first);
      const thead = `<thead><tr>${keys.map((k) => `<th>${html(k)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${content
        .map(
          (row: any) =>
            `<tr>${keys.map((k) => `<td>${html(String(row?.[k] ?? ''))}</td>`).join('')}</tr>`,
        )
        .join('')}</tbody>`;
      inner = `<div class="m-table-wrap"><table class="m-table">${thead}${tbody}</table></div>`;
    } else {
      inner = `<ul class="m-members">${content.map((item) => `<li>${html(String(item))}</li>`).join('')}</ul>`;
    }
  } else if (typeof content === 'object') {
    const entries = Object.entries(content as Record<string, unknown>);
    if (entries.length === 0) return '';
    inner = `<dl class="m-facts">${entries
      .map(([k, v]) => `<dt>${html(k)}</dt><dd>${html(String(v ?? ''))}</dd>`)
      .join('')}</dl>`;
  } else if (typeof content === 'string') {
    inner = renderMarkdownTable(content);
  } else {
    inner = `<div class="m-note">${html(String(content))}</div>`;
  }

  return `<details class="m-inspector-section" open>
    <summary>
      <h3>${html(title)}</h3>
      <svg class="m-section-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
    </summary>
    <div class="m-section-body">${inner}</div>
  </details>`;
}

function activateInspectorTab(panel: HTMLElement, tabId: string): void {
  const currentTab = currentTabsList.find((t) => t.id === tabId) ?? currentTabsList[0];
  if (!currentTab) return;

  if (currentActiveCleanup) {
    try {
      currentActiveCleanup();
    } catch (e) {
      console.error(e);
    }
    currentActiveCleanup = undefined;
  }

  const tabs = findAll(panel, 'inspector.tab');
  const panes = findAll(panel, 'inspector.pane');
  for (const tab of tabs) {
    const active = param(tab, 'tab') === currentTab.id;
    tab.classList.toggle('is-active', active);
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  }
  for (const pane of panes) {
    const active = pane.id === `m-pane-${currentTab.id}`;
    pane.classList.toggle('is-active', active);
    pane.classList.toggle('active', active);
    pane.hidden = !active;
  }

  const pane = panes.find((p) => p.id === `m-pane-${currentTab.id}`);
  if (pane && currentTab.render) {
    const cleanup = currentTab.render(pane);
    if (typeof cleanup === 'function') {
      currentActiveCleanup = cleanup;
    }
  }

  if (
    window.innerWidth < 768 &&
    (currentTab.id === 'interfaces' || currentTab.id === 'metadata' || currentTab.id === 'config')
  ) {
    setSheetSnap(panel, 'full');
  }

  emitEvent('tabchange', currentTab.id);
}

/** Docked right inspector on >= 768px: clear any inline coordinates; if opening the docked column covered a right-edge node, nudge camera left into the unobstructed stage. */
function positionInspectorPopover(_ctx?: Ctx): void {
  const panel = maybe(document, 'inspector.panel');
  if (!panel) return;
  panel.style.left = '';
  panel.style.top = '';
}

function nudgeClearOfHudCard(ctx: Ctx, box: { x: number; y: number; w: number; h: number } | undefined): void {
  if (!box || window.innerWidth < 768) return;
  const panel = maybe(document, 'inspector.panel');
  if (!panel || panel.hidden) return;
  const stageRect = ctx.stage.getBoundingClientRect();
  if (!stageRect.width || !stageRect.height) return;
  const cam = ctx.camera.get();
  const sx = box.x * cam.k + cam.x;
  const sw = box.w * cam.k;
  const safeRight = stageRect.width - 24;
  if (sx + sw > safeRight) {
    const shiftX = sx + sw - (stageRect.width - 32);
    ctx.camera.set({ x: cam.x - shiftX, y: cam.y }, true);
  }
}

function bindInspectorTabs(panel: HTMLElement): void {
  find(panel, 'inspector.tabs').addEventListener('click', (ev) => {
    const btn = closestHook(ev.target, 'inspector.tab');
    const tab = btn ? param(btn, 'tab') : undefined;
    if (tab) activateInspectorTab(panel, tab);
  });
}

function recenterActiveSelection(ctx: Ctx, animate: boolean): void {
  if (ctx.selected) {
    const b = nodeWorldBox(ctx, ctx.selected);
    if (b) ctx.camera.reCenter(b, animate);
  } else if (currentInspectedItem?.type === 'edge') {
    const b = linkWorldBox(ctx, currentInspectedItem.item as DataLink);
    if (b) ctx.camera.reCenter(b, animate);
  }
}

function setupInspector(ctx: Ctx): void {
  const panel = find(document, 'inspector.panel');
  const closeBtn = find(panel, 'inspector.close');
  const handle = find(panel, 'inspector.handle');
  const bodyEl = find(panel, 'inspector.body');
  const headEl = closeBtn.parentElement;
  const primarySlot = headEl?.parentElement;
  const splitContainer = primarySlot?.parentElement;
  panel.setAttribute('data-split-dir', splitDir);

  // ── Outer left gutter resize handle (expands/narrows inspector card on >= 768px) ──
  const outerResizer = document.createElement('div');
  outerResizer.className = 'm-inspector-resizer';
  outerResizer.setAttribute('role', 'separator');
  outerResizer.setAttribute('aria-orientation', 'vertical');
  outerResizer.setAttribute('aria-label', 'Resize inspector');
  outerResizer.title = 'Drag to resize inspector';
  const outerPill = document.createElement('div');
  outerPill.className = 'm-inspector-resizer-pill';
  outerResizer.appendChild(outerPill);
  panel.parentElement?.insertBefore(outerResizer, panel);
  inspectorOuterResizer = outerResizer;

  let singleCustomW: number | undefined;
  let dualCustomW: number | undefined;
  const applyInspectorWidthVars = (): void => {
    if (singleCustomW !== undefined) panel.style.setProperty('--inspector-w', `${singleCustomW}px`);
    if (dualCustomW !== undefined) panel.style.setProperty('--inspector-dual-w', `${dualCustomW}px`);
  };

  let outerDrag: { ptr: number; startX: number; startW: number; dualHoriz: boolean } | undefined;
  const onOuterMove = (ev: PointerEvent): void => {
    if (!outerDrag || ev.pointerId !== outerDrag.ptr) return;
    const maxW = Math.max(360, Math.round((window.innerWidth || 1400) * 0.64));
    const minW = outerDrag.dualHoriz ? 460 : 280;
    const nextW = Math.min(maxW, Math.max(minW, Math.round(outerDrag.startW + (outerDrag.startX - ev.clientX))));
    if (outerDrag.dualHoriz) dualCustomW = nextW;
    else singleCustomW = nextW;
    applyInspectorWidthVars();
  };
  const endOuterDrag = (ev: PointerEvent): void => {
    if (!outerDrag || ev.pointerId !== outerDrag.ptr) return;
    outerDrag = undefined;
    panel.classList.remove('is-resizing');
    document.body.style.cursor = '';
    window.removeEventListener('pointermove', onOuterMove);
    window.removeEventListener('pointerup', endOuterDrag);
    window.removeEventListener('pointercancel', endOuterDrag);
  };
  outerResizer.addEventListener('pointerdown', (ev) => {
    if (window.innerWidth < 768 || panel.hidden) return;
    ev.preventDefault();
    ev.stopPropagation();
    const dualHoriz = panel.classList.contains('is-dual') && splitDir === 'horizontal';
    outerDrag = {
      ptr: ev.pointerId,
      startX: ev.clientX,
      startW: panel.getBoundingClientRect().width || (dualHoriz ? (dualCustomW ?? 660) : (singleCustomW ?? 340)),
      dualHoriz,
    };
    panel.classList.add('is-resizing');
    document.body.style.cursor = 'col-resize';
    outerResizer.setPointerCapture?.(ev.pointerId);
    window.addEventListener('pointermove', onOuterMove);
    window.addEventListener('pointerup', endOuterDrag);
    window.addEventListener('pointercancel', endOuterDrag);
  });

  // ── Header Pin & Split-Orientation controls + Resizable Secondary Device Slot ──
  const actionsWrap = document.createElement('div');
  actionsWrap.className = 'm-inspector-actions';

  const pinSvgOutline =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" x2="12" y1="17" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>';
  const pinSvgFilled =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" x2="12" y1="17" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>';

  const pinBtn = document.createElement('button');
  pinBtn.type = 'button';
  pinBtn.className = 'm-insp-act';
  pinBtn.setAttribute('aria-pressed', 'false');
  pinBtn.setAttribute('aria-label', 'Pin device');
  pinBtn.innerHTML = pinSvgOutline;

  const splitDirBtn = document.createElement('button');
  splitDirBtn.type = 'button';
  splitDirBtn.className = 'm-insp-act';
  splitDirBtn.hidden = true;
  const rowsSvg =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><line x1="3" x2="21" y1="12" y2="12"/></svg>';
  const colsSvg =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><line x1="12" x2="12" y1="3" y2="21"/></svg>';

  actionsWrap.append(splitDirBtn, pinBtn);
  headEl?.insertBefore(actionsWrap, closeBtn);

  // Inner resizable split divider + secondary slot
  const splitHandle = document.createElement('div');
  splitHandle.className = 'm-inspector-split-handle';
  splitHandle.hidden = true;
  const splitGrip = document.createElement('div');
  splitGrip.className = 'm-inspector-split-grip';
  splitHandle.appendChild(splitGrip);

  const secSlot = document.createElement('div');
  secSlot.className = 'm-inspector-slot m-slot-secondary';
  secSlot.hidden = true;
  const secHead = document.createElement('div');
  secHead.className = 'm-inspector-head';
  const secId = document.createElement('div');
  secId.className = 'm-inspector-id';
  const secTitle = document.createElement('span');
  secTitle.className = 'm-inspector-title';
  const secDesc = document.createElement('small');
  secDesc.className = 'm-inspector-desc';
  secId.append(secTitle, secDesc);

  const secActions = document.createElement('div');
  secActions.className = 'm-inspector-actions';
  const secPinBtn = document.createElement('button');
  secPinBtn.type = 'button';
  secPinBtn.className = 'm-insp-act';
  secPinBtn.setAttribute('aria-pressed', 'false');
  secPinBtn.setAttribute('aria-label', 'Pin second device');
  secPinBtn.innerHTML = pinSvgOutline;
  secActions.appendChild(secPinBtn);

  const secClose = document.createElement('button');
  secClose.type = 'button';
  secClose.className = 'm-inspector-close';
  secClose.setAttribute('aria-label', 'Close second device');
  secClose.innerHTML = closeBtn.innerHTML;
  secHead.append(secId, secActions, secClose);

  const secTabsBar = document.createElement('div');
  secTabsBar.className = 'm-inspector-tabs';
  secTabsBar.setAttribute('role', 'tablist');
  const secBody = document.createElement('div');
  secBody.className = 'm-inspector-body';
  secSlot.append(secHead, secTabsBar, secBody);

  if (splitContainer && splitContainer.classList.contains('m-inspector-split')) {
    splitContainer.append(splitHandle, secSlot);
  }

  let splitDragPtr: number | undefined;
  const onSplitMove = (ev: PointerEvent): void => {
    if (ev.pointerId !== splitDragPtr || !splitContainer) return;
    const rect = splitContainer.getBoundingClientRect();
    const ratio =
      splitDir === 'horizontal'
        ? ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100
        : ((ev.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    const clamped = Math.min(72, Math.max(28, ratio));
    panel.style.setProperty('--split-ratio', `${clamped.toFixed(1)}%`);
  };
  const endSplitDrag = (ev: PointerEvent): void => {
    if (ev.pointerId !== splitDragPtr) return;
    splitDragPtr = undefined;
    document.body.style.cursor = '';
    window.removeEventListener('pointermove', onSplitMove);
    window.removeEventListener('pointerup', endSplitDrag);
    window.removeEventListener('pointercancel', endSplitDrag);
  };
  splitHandle.addEventListener('pointerdown', (ev) => {
    if (!splitContainer) return;
    ev.preventDefault();
    ev.stopPropagation();
    splitDragPtr = ev.pointerId;
    document.body.style.cursor = splitDir === 'horizontal' ? 'col-resize' : 'row-resize';
    splitHandle.setPointerCapture?.(ev.pointerId);
    window.addEventListener('pointermove', onSplitMove);
    window.addEventListener('pointerup', endSplitDrag);
    window.addEventListener('pointercancel', endSplitDrag);
  });

  syncSplitControls = (): void => {
    const dual = Boolean(ctx.compared && !secSlot.hidden);
    const isEdge = currentInspectedItem?.type === 'edge';
    panel.classList.toggle('is-dual', dual);
    panel.setAttribute('data-split-dir', splitDir);
    // Pin button stays visible on BOTH panes even while dual-split is open so either pane can be pinned/unpinned anytime
    pinBtn.hidden = isEdge;
    pinBtn.setAttribute('aria-pressed', String(primaryPinned));
    pinBtn.innerHTML = primaryPinned ? pinSvgFilled : pinSvgOutline;
    pinBtn.title = primaryPinned ? 'Unpin pane' : 'Pin pane (clicking another node opens beside it)';
    secPinBtn.setAttribute('aria-pressed', String(secondaryPinned));
    secPinBtn.innerHTML = secondaryPinned ? pinSvgFilled : pinSvgOutline;
    secPinBtn.title = secondaryPinned ? 'Unpin pane' : 'Pin pane';
    splitDirBtn.hidden = !dual;
    splitDirBtn.innerHTML = splitDir === 'horizontal' ? rowsSvg : colsSvg;
    splitDirBtn.title = splitDir === 'horizontal' ? 'Stack top / bottom' : 'Split side by side';
    splitHandle.hidden = !dual;
  };

  pinBtn.addEventListener('click', () => {
    primaryPinned = !primaryPinned;
    syncSplitControls?.();
  });

  secPinBtn.addEventListener('click', () => {
    secondaryPinned = !secondaryPinned;
    syncSplitControls?.();
  });

  splitDirBtn.addEventListener('click', () => {
    splitDir = splitDir === 'horizontal' ? 'vertical' : 'horizontal';
    panel.style.setProperty('--split-ratio', '50%');
    syncSplitControls?.();
  });

  secClose.addEventListener('click', () => {
    clearSecondaryDevice(ctx);
  });

  let secWantedTab = 'overview';
  mountSecondarySlot = (maps, d, onGoto): void => {
    const zoneLabel = d.zone ? (ctx.data.zones.find((z) => z.id === d.zone)?.name ?? d.zone) : undefined;
    secTitle.textContent = d.name;
    secDesc.textContent = [d.role ?? d.tier, zoneLabel].filter(Boolean).join(' · ');

    const tabs = buildDeviceTabsList(maps, d, onGoto);
    secTabsBar.innerHTML = '';
    secBody.innerHTML = '';
    const tabBtns: Array<{ id: string; btn: HTMLButtonElement; pane: HTMLDivElement; render?: TabInstance['render'] }> = [];

    const activateSec = (tabId: string): void => {
      const target = tabBtns.find((x) => x.id === tabId) ?? tabBtns[0];
      if (!target) return;
      secWantedTab = target.id;
      if (secondaryActiveCleanup) {
        try {
          secondaryActiveCleanup();
        } catch (e) {
          console.error(e);
        }
        secondaryActiveCleanup = undefined;
      }
      for (const entry of tabBtns) {
        const active = entry.id === target.id;
        entry.btn.classList.toggle('active', active);
        entry.btn.classList.toggle('is-active', active);
        entry.btn.setAttribute('aria-selected', String(active));
        entry.pane.hidden = !active;
        entry.pane.classList.toggle('active', active);
      }
      if (target.render) {
        const cleanup = target.render(target.pane);
        if (typeof cleanup === 'function') secondaryActiveCleanup = cleanup;
      }
    };

    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'm-tab-btn';
      btn.setAttribute('role', 'tab');
      btn.textContent = t.label;
      btn.addEventListener('click', () => activateSec(t.id));
      secTabsBar.appendChild(btn);

      const pane = document.createElement('div');
      pane.className = 'm-inspector-pane';
      pane.setAttribute('role', 'tabpanel');
      pane.hidden = true;
      secBody.appendChild(pane);

      tabBtns.push({ id: t.id, btn, pane, render: t.render });
    }

    secSlot.hidden = false;
    splitHandle.hidden = false;
    activateSec(tabs.some((t) => t.id === secWantedTab) ? secWantedTab : (tabs[0]?.id ?? 'overview'));
    syncSplitControls?.();
  };

  unmountSecondarySlot = (): void => {
    secSlot.hidden = true;
    splitHandle.hidden = true;
    secTabsBar.innerHTML = '';
    secBody.innerHTML = '';
    panel.style.removeProperty('--split-ratio');
  };

  const footer = document.createElement('div');
  footer.className = 'm-drawer-footer';
  const footerClose = document.createElement('button');
  footerClose.type = 'button';
  footerClose.className = 'm-drawer-close-btn';
  footerClose.textContent = 'Close';
  footerClose.addEventListener('click', () => closeMobileDrawerAnimated(ctx));
  footer.appendChild(footerClose);
  panel.appendChild(footer);

  closeBtn.addEventListener('click', () => {
    closePrimaryDevice(ctx);
  });
  bindInspectorTabs(panel);

  // In-card mobile Drawer (< 768px): opens on the bottom 50% of .m-stage-body
  // (keeping the diagram visible on the top 50%), pulls UP strictly inside the
  // 20px-curved card (max stageH - 8px), and pulls DOWN to return to 50% or close.
  let activePtr: number | undefined;
  let startY = 0;
  let startX = 0;
  let startH = 0;
  let stageH = 680;
  let startSnap: SheetSnap = 'half';
  let lastY = 0;
  let lastT = 0;
  let vy = 0;
  let dragging = false;
  let fromHandle = false;
  let fromBody = false;

  const tabsEl = find(panel, 'inspector.tabs');
  panel.addEventListener('pointerdown', (ev) => {
    if (window.innerWidth >= 768 || activePtr !== undefined) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    const target = ev.target as Node;
    if (closeBtn.contains(target) || footer.contains(target) || tabsEl.contains(target)) return;

    const onHandle = handle.contains(target);
    const onHead = Boolean(headEl && headEl.contains(target));
    const onBody = bodyEl.contains(target);
    const snap = getSheetSnap(panel);
    startSnap = snap === 'full' ? 'full' : 'half';

    // Allow pulling up from half anywhere on handle/header/body-top, or pulling down when body is scrolled to top
    if (!onHandle && !onHead && !(onBody && (startSnap === 'half' || bodyEl.scrollTop <= 0))) return;

    activePtr = ev.pointerId;
    startY = ev.clientY;
    startX = ev.clientX;
    lastY = ev.clientY;
    lastT = ev.timeStamp || performance.now();
    vy = 0;
    dragging = false;
    fromHandle = onHandle;
    fromBody = onBody && !onHandle && !onHead;
    stageH = Math.max(240, ctx.stage.getBoundingClientRect().height || (window.innerHeight - 60));
    const halfH = Math.round(stageH * 0.5);
    const fullH = stageH - 8;
    startH = panel.getBoundingClientRect().height || (startSnap === 'full' ? fullH : halfH);
    if (onHandle) handle.setPointerCapture?.(ev.pointerId);
  });

  panel.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== activePtr) return;
    const dy = ev.clientY - startY;
    const dx = ev.clientX - startX;

    if (!dragging) {
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        activePtr = undefined;
        return;
      }
      // If drawer is already expanded to full and user scrolls down content (dy < 0), let inner body scroll normally!
      if (fromBody && startSnap === 'full' && !(bodyEl.scrollTop <= 0 && dy > 6)) {
        activePtr = undefined;
        return;
      }
      // In half mode, if user pulls UP on body while body can scroll, expand drawer to full first so they get full card height!
      if (fromBody && startSnap === 'half' && dy > 6 && bodyEl.scrollTop > 0) {
        activePtr = undefined;
        return;
      }
      dragging = true;
      panel.classList.add('is-dragging');
      panel.setPointerCapture?.(ev.pointerId);
    }

    ev.preventDefault();
    const now = ev.timeStamp || performance.now();
    const dt = now - lastT;
    if (dt > 0) {
      const instVy = (ev.clientY - lastY) / dt;
      vy = vy === 0 ? instVy : 0.6 * instVy + 0.4 * vy;
    }
    lastY = ev.clientY;
    lastT = now;

    const maxInCardH = stageH - 8; // strictly inside the 20px-curved card!
    const rawH = startH - dy;
    if (rawH >= 80) {
      panel.style.transform = '';
      panel.style.height = `${Math.round(Math.min(maxInCardH, rawH))}px`;
    } else {
      panel.style.height = '80px';
      panel.style.transform = `translateY(${Math.round(80 - rawH)}px)`;
    }
  });

  const finishGesture = (ev: PointerEvent): void => {
    if (ev.pointerId !== activePtr) return;
    const wasDragging = dragging;
    const dy = ev.clientY - startY;
    activePtr = undefined;
    dragging = false;
    panel.classList.remove('is-dragging');

    if (ev.type === 'pointercancel') {
      panel.style.height = '';
      panel.style.transform = '';
      setSheetSnap(panel, startSnap);
      return;
    }

    if (!wasDragging) {
      if (Math.abs(dy) < 8 && fromHandle) {
        setSheetSnap(panel, startSnap === 'half' ? 'full' : 'half');
      }
      return;
    }

    const endH = startH - dy;
    const halfH = stageH * 0.5;
    panel.style.height = '';
    panel.style.transform = '';

    // Pull UP -> expand strictly inside the curved card ('full' = calc(100% - 8px))
    if (vy < -0.35 || endH > stageH * 0.68) {
      setSheetSnap(panel, 'full');
      return;
    }
    // From full, pulling DOWN returns to bottom half ('half' = 50%) unless pulled way past bottom
    if (startSnap === 'full' && endH >= stageH * 0.24) {
      setSheetSnap(panel, 'half');
      return;
    }
    // From half, pulling DOWN below 30% of card (or fast downward swipe) closes the drawer
    if (endH < halfH * 0.62 || (startSnap === 'half' && vy > 0.45)) {
      closeMobileDrawerAnimated(ctx);
      return;
    }
    setSheetSnap(panel, 'half');
  };

  panel.addEventListener('pointerup', finishGesture);
  panel.addEventListener('pointercancel', finishGesture);
}

function renderInspectorTabsAndPanes(panel: HTMLElement, tabs: TabInstance[]): void {
  currentTabsList = tabs;
  const tabsBar = find(panel, 'inspector.tabs');
  const body = find(panel, 'inspector.body');

  tabsBar.innerHTML = tabs
    .map(
      (t) =>
        `<button class="m-tab-btn" ${hookAttr('inspector.tab')} ${ATTR.tab}="${html(t.id)}" type="button" role="tab" aria-selected="false">${html(t.label)}</button>`,
    )
    .join('');

  const existingPanes = new Set<string>();
  for (const pane of findAll(body, 'inspector.pane')) {
    const id = pane.id.replace('m-pane-', '');
    existingPanes.add(id);
  }
  for (const t of tabs) {
    if (!existingPanes.has(t.id)) {
      const pane = document.createElement('div');
      pane.id = `m-pane-${t.id}`;
      pane.className = 'm-inspector-pane m-tab-pane';
      markHook(pane, 'inspector.pane');
      pane.setAttribute('role', 'tabpanel');
      pane.hidden = true;
      body.appendChild(pane);
    }
  }

  const activeBtn = findAll(tabsBar, 'inspector.tab').find((b) => b.classList.contains('is-active') || b.classList.contains('active'));
  const wantedTabId = activeBtn ? param(activeBtn, 'tab') : undefined;
  const nextTabId = tabs.some((t) => t.id === wantedTabId) ? wantedTabId! : tabs[0]?.id;
  if (nextTabId) {
    activateInspectorTab(panel, nextTabId);
  }
}

function sentenceStatus(status?: string): string {
  const s = (status || 'unknown').trim();
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function renderStatusBadge(status?: string): string {
  const raw = status || 'unknown';
  const safe = cssSafe(raw);
  const label = sentenceStatus(raw);
  return `<span class="m-status-badge m-status-${safe}" title="Status: ${html(label)}"><span class="m-status-dot"></span><span class="m-status-text">${html(label)}</span></span>`;
}

let hwUidSeq = 0;

function formatPortReadoutHtml(p: ResolvedDiagramPort): string {
  const h = html;
  const dotHex = PORT_SIGNAL_HEX[p.status] ?? '#4cbc64';
  const vlanTag = p.vlans ? `VLAN ${p.vlans}` : undefined;
  const parts = [
    p.speed,
    p.poe ? poeLabel(p.poe) : undefined,
    vlanTag,
    p.peerName ? `→ ${p.peerName}${p.peerPort ? `:${p.peerPort}` : ''}` : 'Unpatched',
  ].filter(Boolean);
  return `<span class="m-insp-portfoot-dot" style="background:${h(dotHex)}"></span><strong>${h(p.port)}</strong><span>${h(parts.join(' · '))}</span>`;
}

function highlightCanvasEdge(edgeId: string | undefined): void {
  if (!activeCtx || activeCtx.mode !== 'svg' || !activeCtx.svg) return;
  if (edgeId) {
    for (const [id, path] of activeCtx.edgeEls) {
      path.classList.toggle('is-path', id === edgeId);
      setChipsHot(activeCtx, id, id === edgeId);
    }
  } else if (activeCtx.selected) {
    applyFocus(activeCtx, activeCtx.selected);
  }
}

function buildDeviceTabsList(
  maps: DeviceMaps,
  d: DataDevice,
  onGoto: (id: string) => void,
): TabInstance[] {
  const zoneLabel = d.zone
    ? (activeCtx?.data.zones.find((z) => z.id === d.zone)?.name ?? d.zone)
    : undefined;
  const h = html;

  const identityExtras = [
    renderStatusBadge(d.status),
    d.mgmtIp ? `<code class="m-ip-chip" title="Click to copy management IP">${h(d.mgmtIp)}</code>` : '',
  ].filter(Boolean).join('');

  const showTier = Boolean(d.tier && (!d.role || d.tier.toLowerCase() !== d.role.toLowerCase()));
  const formattedFacts: Array<[string, string | undefined]> = [
    ['Device ID', `<code class="m-ip-chip" title="Click to copy device ID">${h(d.id)}</code>`],
    ['Role', d.role ? h(d.role) : undefined],
    ['Tier', showTier ? h(d.tier!) : undefined],
    ['Zone', zoneLabel ? h(zoneLabel) : undefined],
    ['HA pair', d.haPairWith ? `<button type="button" class="m-ha-chip" data-goto="${h(d.haPairWith)}"><span>⇄</span> ${h(maps.deviceById.get(d.haPairWith)?.name ?? d.haPairWith)}</button>` : undefined],
    ['Tags', d.tags && d.tags.length > 0 ? h(d.tags.join(' · ')) : undefined],
  ];
  const links = maps.linksByDevice.get(d.id) ?? [];
  const resolvedPorts = resolveDevicePorts(
    d,
    links,
    activeCtx?.data.networks,
    (id) => maps.deviceById.get(id)?.name ?? id,
  );
  const fullPage =
    maps.devicePages.includes(d.id) && currentPage() !== `devices/${d.id}.html`
      ? `<a class="m-full-link" href="${rootPrefix()}devices/${encodeURIComponent(d.id)}.html#d=${encodeURIComponent(d.id)}">Open page<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg></a>`
      : '';

  const tabsList: TabInstance[] = [
    {
      id: 'overview',
      label: 'Overview',
      render: (container) => {
        const showHw = resolvedPorts.length > 0 || Boolean(d.hardware);
        const hwUid = `mhw-${++hwUidSeq}`;
        const linkById = new Map(links.map((lk) => [lk.id, lk]));
        const hwView = showHw
          ? renderDeviceHardwareView(d, resolvedPorts, hwUid, {
              peerOf: (peerId) => {
                const pd = maps.deviceById.get(peerId);
                return pd
                  ? {
                      id: pd.id,
                      name: pd.name,
                      icon: pd.icon,
                      status: pd.status,
                      mgmtIp: pd.mgmtIp,
                      role: pd.role,
                    }
                  : undefined;
              },
              linkMetaOf: (linkId) => {
                const lk = linkById.get(linkId);
                return lk ? { lag: lk.lag, encap: lk.encap, color: lk.color } : undefined;
              },
            })
          : undefined;
        const patchedCount = resolvedPorts.filter((p) => p.connected).length;
        const surfaceStyle = d.hardware?.surfaceColor
          ? ` style="--hw-surface:${h(d.hardware.surfaceColor)}"`
          : '';
        const hwCardHtml = hwView
          ? [
              `<div class="m-insp-hwcard"${surfaceStyle}>`,
              `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${hardwareDefsSvg(hwUid)}</defs></svg>`,
              `<div class="m-insp-hwbar"><span class="m-insp-hwkind">${h(hwView.kindLabel)} · Wiring</span><span class="m-insp-hwmeta">${patchedCount}/${resolvedPorts.length} patched</span></div>`,
              `<div class="m-insp-hwstage">${hwView.markup}</div>`,
              resolvedPorts[0]
                ? `<div class="m-insp-portfoot" role="status">${formatPortReadoutHtml(resolvedPorts[0])}</div>`
                : '',
              `</div>`,
            ].join('')
          : '';

        const connectedPorts = resolvedPorts.filter((p) => p.peerId);
        const connectedHtml =
          connectedPorts.length > 0
            ? [
                `<div class="m-conn-block">`,
                `<div class="m-conn-head"><span>Connected devices</span><span class="m-conn-count">${connectedPorts.length}</span></div>`,
                `<ul class="m-conn-list">`,
                ...connectedPorts.map((p) => {
                  const pIdx = resolvedPorts.indexOf(p);
                  const peerDev = p.peerId ? maps.deviceById.get(p.peerId) : undefined;
                  const peerName = peerDev?.name ?? p.peerName ?? p.peerId ?? '';
                  const iconRef = peerDev ? `#ic-${cssSafe(peerDev.icon)}` : '';
                  const portPath = `${p.port} → ${p.peerPort ?? '—'}`;
                  const badge = [p.speed, p.poe ? poeLabel(p.poe) : undefined, p.vlans ? `v${p.vlans}` : undefined].filter(Boolean).slice(0, 2).join(' · ');
                  return `<li><button type="button" class="m-conn-row${pIdx === 0 ? ' is-active' : ''}" data-goto="${h(p.peerId!)}" data-port-idx="${pIdx}" title="Click to inspect · Shift+click to compare in split"><span class="m-conn-main">${iconRef ? `<svg class="m-conn-icon" viewBox="0 0 48 48" aria-hidden="true"><use href="${iconRef}" width="48" height="48"/></svg>` : ''}<span class="m-conn-text"><span class="m-conn-name">${h(peerName)}</span><span class="m-conn-ports">${h(portPath)}</span></span></span>${badge ? `<span class="m-conn-badge">${h(badge)}</span>` : ''}</button></li>`;
                }),
                `</ul>`,
                `</div>`,
              ].join('')
            : '';

        container.innerHTML = [
          `<div class="m-icon-badge"><svg viewBox="0 0 48 48"><use href="#ic-${cssSafe(d.icon)}" width="48" height="48"/></svg><div class="m-quick-badges">${identityExtras}</div>${fullPage}</div>`,
          hwCardHtml,
          connectedHtml,
          `<dl class="m-facts">${formattedFacts
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => `<dt>${h(k)}</dt><dd>${v!}</dd>`)
            .join('')}</dl>`,
          d.stack
            ? `<div class="m-drawer-subhead">Members (${d.stack.members.length})</div><ul class="m-members">${d.stack.members
                .map((m) => `<li>${h(m)}</li>`)
                .join('')}</ul>`
            : '',
          d.note ? `<div class="m-note">${renderInlineMd(d.note)}</div>` : '',
        ].join('');

        // Wire interactive hardware port slots, cable drops, peer cards & list rows (zero hooks-guard selector literals)
        const readoutEl = container.querySelector<HTMLElement>('[role="status"]');
        const portSyncedEls = Array.from(container.querySelectorAll<Element>('button, g')).filter((el) =>
          el.hasAttribute('data-port-idx'),
        );
        const cableEls = Array.from(container.querySelectorAll<SVGElement>('g')).filter((el) =>
          el.hasAttribute('data-link-id'),
        );
        const slotOnlyEls = portSyncedEls.filter(
          (el) => !el.hasAttribute('data-goto') && !el.hasAttribute('data-link-id'),
        );
        const gotoEls = Array.from(container.querySelectorAll<Element>('[data-goto]'));

        const setActivePort = (idx: number): void => {
          const port = resolvedPorts[idx];
          if (!port) return;
          for (const el of portSyncedEls) {
            el.classList.toggle('is-active', Number(el.getAttribute('data-port-idx')) === idx);
          }
          if (readoutEl) readoutEl.innerHTML = formatPortReadoutHtml(port);
          highlightCanvasEdge(port.linkId);
        };

        for (const s of slotOnlyEls) {
          const idx = Number(s.getAttribute('data-port-idx'));
          s.addEventListener('pointerenter', () => setActivePort(idx));
          s.addEventListener('focus', () => setActivePort(idx));
          s.addEventListener('click', (ev) => {
            setActivePort(idx);
            const port = resolvedPorts[idx];
            if (port?.peerId && (ev as MouseEvent).shiftKey && activeCtx) {
              const resolved = resolveNodeFor(activeCtx, port.peerId);
              if (resolved !== undefined) selectDevice(activeCtx, resolved, false, true);
            }
          });
          s.addEventListener('pointerleave', () => highlightCanvasEdge(undefined));
        }

        for (const cableEl of cableEls) {
          const idx = Number(cableEl.getAttribute('data-port-idx'));
          const linkId = cableEl.getAttribute('data-link-id');
          cableEl.addEventListener('pointerenter', () => setActivePort(idx));
          cableEl.addEventListener('focus', () => setActivePort(idx));
          cableEl.addEventListener('pointerleave', () => highlightCanvasEdge(undefined));
          cableEl.addEventListener('click', () => {
            if (!linkId || !activeCtx) return;
            const targetLink = linkById.get(linkId);
            if (targetLink) selectLink(activeCtx, targetLink, false);
          });
        }

        for (const btn of gotoEls) {
          const pIdxAttr = btn.getAttribute('data-port-idx');
          if (pIdxAttr !== null) {
            const pIdx = Number(pIdxAttr);
            btn.addEventListener('pointerenter', () => setActivePort(pIdx));
            btn.addEventListener('focus', () => setActivePort(pIdx));
            btn.addEventListener('pointerleave', () => highlightCanvasEdge(undefined));
          }
          btn.addEventListener('click', (ev) => {
            const gid = btn.getAttribute('data-goto');
            if (!gid) return;
            if ((ev as MouseEvent).shiftKey && activeCtx) {
              const resolved = resolveNodeFor(activeCtx, gid);
              if (resolved !== undefined) selectDevice(activeCtx, resolved, false, true);
              return;
            }
            onGoto(gid);
          });
        }
        for (const ipEl of container.querySelectorAll<HTMLElement>('.m-ip-chip')) {
          ipEl.addEventListener('click', () => {
            if (navigator.clipboard) void navigator.clipboard.writeText(ipEl.textContent?.trim() ?? '');
          });
        }
      },
    },
  ];

  if (resolvedPorts.length > 0) {
    tabsList.push({
      id: 'interfaces',
      label: `Ports (${resolvedPorts.length})`,
      render: (container) => {
        container.innerHTML = `<table class="m-table"><thead><tr><th>Port</th><th>Media</th><th>VLAN</th><th>Peer</th></tr></thead><tbody>${resolvedPorts
          .map((p) => {
            const mediaCell = [p.speed, p.media.toUpperCase(), p.poe ? poeLabel(p.poe) : undefined].filter(Boolean).join(' · ');
            const peerCell = p.peerId
              ? `<button type="button" class="m-ha-chip" data-goto="${h(p.peerId)}">${h(p.peerName ?? p.peerId)}${p.peerPort ? `:${h(p.peerPort)}` : ''}</button>`
              : '—';
            return `<tr><td><code>${h(p.port)}</code></td><td>${h(mediaCell)}</td><td>${h(p.vlans ?? '')}</td><td>${peerCell}</td></tr>`;
          })
          .join('')}</tbody></table>`;
        for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-goto]')) {
          btn.addEventListener('click', (ev) => {
            const gid = btn.dataset['goto']!;
            if ((ev as MouseEvent).shiftKey && activeCtx) {
              const resolved = resolveNodeFor(activeCtx, gid);
              if (resolved !== undefined) selectDevice(activeCtx, resolved, false, true);
              return;
            }
            onGoto(gid);
          });
        }
      },
    });
  }

  if (links.length > 0) {
    tabsList.push({
      id: 'neighbors',
      label: `Neighbors (${links.length})`,
      render: (container) => {
        container.innerHTML = `<ul class="m-links">${links
          .map((l) => {
            const mine = l.from.device === d.id ? l.from : l.to;
            const other = l.from.device === d.id ? l.to : l.from;
            const otherName = maps.deviceById.get(other.device)?.name ?? other.device;
            const words = [...linkSemanticsWords(l), l.kind, l.speed].filter(Boolean).join(' · ');
            const meta = `<span class="m-link-meta">${linkSwatch(l)}${words ? `<span>${h(words)}</span>` : ''}</span>`;
            return `<li><button type="button" data-goto="${h(other.device)}" title="Click to inspect · Shift+click to compare in split"><span class="m-link-other">${h(otherName)}</span><span class="m-link-ports">${h(mine.port ?? '—')} → ${h(other.port ?? '—')}</span>${meta}</button></li>`;
          })
          .join('')}</ul>`;
        for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-goto]')) {
          btn.addEventListener('click', (ev) => {
            const gid = btn.dataset['goto']!;
            if ((ev as MouseEvent).shiftKey && activeCtx) {
              const resolved = resolveNodeFor(activeCtx, gid);
              if (resolved !== undefined) selectDevice(activeCtx, resolved, false, true);
              return;
            }
            onGoto(gid);
          });
        }
      },
    });
  }

  const customTabs = Array.from(customTabsRegistry.values())
    .filter((t) => (!t.target || t.target === 'device' || t.target === 'both') && (!t.visible || t.visible(d, activeCtx)))
    .sort((a, b) => (a.order ?? 50) - (b.order ?? 50));

  for (const ct of customTabs) {
    tabsList.push({
      id: ct.id,
      label: ct.label,
      render: (container) => ct.render(d, container, activeCtx),
    });
  }

  const hasCustom =
    (d.customFields && Object.keys(d.customFields).length > 0) ||
    (d.sections && Object.keys(d.sections).length > 0);
  if (hasCustom) {
    tabsList.push({
      id: 'metadata',
      label: 'Custom Fields',
      render: (container) => {
        container.innerHTML = [
          d.customFields && Object.keys(d.customFields).length > 0
            ? renderCustomSection('Custom Fields', d.customFields)
            : '',
          ...(d.sections
            ? Object.entries(d.sections).map(([t, content]) => renderCustomSection(t, content))
            : []),
        ].join('');
      },
    });
  }

  if (d.config) {
    tabsList.push({
      id: 'config',
      label: 'Config',
      render: (container) => {
        container.innerHTML = `<pre class="m-config">${h(d.config!)}</pre>`;
      },
    });
  }

  return tabsList;
}

function fillInspector(maps: DeviceMaps, d: DataDevice, onGoto: (id: string) => void): void {
  if (inspectorOff()) return;
  const panel = find(document, 'inspector.panel');
  const title = find(panel, 'inspector.title');

  activeMaps = maps;
  activeGoto = onGoto;
  currentInspectedItem = { type: 'device', item: d };

  const zoneLabel = d.zone
    ? (activeCtx?.data.zones.find((z) => z.id === d.zone)?.name ?? d.zone)
    : undefined;

  title.textContent = d.name;
  find(panel, 'inspector.desc').textContent = [d.role ?? d.tier, zoneLabel].filter(Boolean).join(' · ');

  const tabsList = buildDeviceTabsList(maps, d, onGoto);

  renderInspectorTabsAndPanes(panel, tabsList);

  clearTimeout(activeDrawerClosingTimer);
  panel.classList.remove('is-closing');
  panel.hidden = false;
  setSheetSnap(panel, 'half');
  positionInspectorPopover(activeCtx);
  requestAnimationFrame(() => positionInspectorPopover(activeCtx));
}

function fillLinkInspector(maps: DeviceMaps, l: DataLink, onGoto: (id: string) => void): void {
  if (inspectorOff()) return;
  const panel = find(document, 'inspector.panel');
  const title = find(panel, 'inspector.title');

  activeMaps = maps;
  activeGoto = onGoto;
  currentInspectedItem = { type: 'edge', item: l };

  const fromDev = maps.deviceById.get(l.from.device);
  const toDev = maps.deviceById.get(l.to.device);
  const fromName = fromDev?.name ?? l.from.device;
  const toName = toDev?.name ?? l.to.device;
  title.textContent = `${fromName} ⟷ ${toName}`;
  find(panel, 'inspector.desc').textContent = [l.kind, l.speed, l.mode].filter(Boolean).join(' · ');

  // Detect sibling LAG bundle members between the same device pair
  const lagMembers =
    l.lag && activeCtx
      ? activeCtx.data.links.filter(
          (other) =>
            other.lag === l.lag &&
            ((other.from.device === l.from.device && other.to.device === l.to.device) ||
              (other.from.device === l.to.device && other.to.device === l.from.device)),
        )
      : [l];

  const h = html;
  const facts: Array<[string, string | undefined]> = [
    ['From', `${fromName}${l.from.port ? ` (${l.from.port})` : ''}`],
    ['To', `${toName}${l.to.port ? ` (${l.to.port})` : ''}`],
    ['Kind', l.kind],
    ['Speed', l.speed],
    ['Mode', l.mode],
    ['VLANs', l.vlans],
    ['Native VLAN', l.nativeVlan !== undefined ? String(l.nativeVlan) : undefined],
    ['LAG', l.lag],
    ['LACP', l.lacp],
    ['Protocol', l.protocol],
    ['Encap', l.encap],
  ];

  const tabsList: TabInstance[] = [
    {
      id: 'overview',
      label: 'Overview',
      render: (container) => {
        const cableUid = `mcab-${++hwUidSeq}`;
        const cableSvg =
          lagMembers.length > 1 && l.lag
            ? renderLagBundleSvg(lagMembers, {
                uid: cableUid,
                lagName: l.lag,
                fromName,
                toName,
              })
            : renderPatchCordSvg(l, { uid: cableUid });

        const epHtml = (dev: DataDevice | undefined, id: string, name: string, port?: string): string =>
          `<button type="button" class="m-cable-ep" data-goto="${h(id)}" title="Click to inspect ${h(name)}">` +
          `<span class="m-cable-ep-top">${
            dev
              ? `<svg class="m-cable-ep-icon" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-${cssSafe(dev.icon)}" width="48" height="48"/></svg>`
              : ''
          }<span class="m-cable-ep-name">${h(name)}</span></span>` +
          `<span class="m-cable-ep-port">${h(port ?? '—')}</span>` +
          `</button>`;

        container.innerHTML = [
          `<div class="m-cable-hero">`,
          `<div class="m-cable-endpoints">${epHtml(fromDev, l.from.device, fromName, l.from.port)}${epHtml(toDev, l.to.device, toName, l.to.port)}</div>`,
          `<div class="m-cable-svg-wrap">${cableSvg}</div>`,
          `<div class="m-cable-actions"><div class="m-quick-badges">${renderStatusBadge(l.status)}</div><button type="button" class="m-cable-compare-btn" value="compare" title="Open both devices side by side">Compare both</button></div>`,
          `</div>`,
          `<dl class="m-facts">${facts
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => `<dt>${h(k)}</dt><dd>${h(v!)}</dd>`)
            .join('')}</dl>`,
          l.note ? `<details class="m-inspector-section" open><summary><h3>Notes</h3><svg class="m-section-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></summary><div class="m-section-body"><div class="m-note">${renderInlineMd(l.note)}</div></div></details>` : '',
        ].join('');

        for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-goto]')) {
          btn.addEventListener('click', () => onGoto(btn.dataset['goto']!));
        }
        const compareBtn = container.querySelector<HTMLButtonElement>('button[value="compare"]');
        compareBtn?.addEventListener('click', () => {
          if (!activeCtx) return;
          const a = resolveNodeFor(activeCtx, l.from.device);
          const b = resolveNodeFor(activeCtx, l.to.device);
          if (a !== undefined) selectDevice(activeCtx, a, false, false);
          if (b !== undefined && b !== a) selectDevice(activeCtx, b, false, true);
        });
      },
    },
  ];

  // Custom registered tabs for edges
  const customTabs = Array.from(customTabsRegistry.values())
    .filter((t) => (t.target === 'edge' || t.target === 'both') && (!t.visible || t.visible(l, activeCtx)))
    .sort((a, b) => (a.order ?? 50) - (b.order ?? 50));

  for (const ct of customTabs) {
    tabsList.push({
      id: ct.id,
      label: ct.label,
      render: (container) => ct.render(l, container, activeCtx),
    });
  }

  const hasCustom =
    (l.customFields && Object.keys(l.customFields).length > 0) ||
    (l.sections && Object.keys(l.sections).length > 0);
  if (hasCustom) {
    tabsList.push({
      id: 'metadata',
      label: 'Custom Fields',
      render: (container) => {
        container.innerHTML = [
          l.customFields && Object.keys(l.customFields).length > 0
            ? renderCustomSection('Custom Fields', l.customFields)
            : '',
          ...(l.sections
            ? Object.entries(l.sections).map(([t, c]) => renderCustomSection(t, c))
            : []),
        ].join('');
      },
    });
  }

  renderInspectorTabsAndPanes(panel, tabsList);

  clearTimeout(activeDrawerClosingTimer);
  panel.classList.remove('is-closing');
  panel.hidden = false;
  setSheetSnap(panel, 'half');
  positionInspectorPopover(activeCtx);
  requestAnimationFrame(() => positionInspectorPopover(activeCtx));
}

// ─── spotlight ──────────────────────────────────────────────────────────────

/** Open / close a panel the phone tab bar drives. */
interface Surface {
  isOpen(): boolean;
  set(open: boolean): void;
}

function setupSpotlight(ctx: Ctx | undefined, data: EmbeddedData): Surface {
  const overlay = find(document, 'spotlight.root');
  const tab = find(document, 'mobile.search');
  const input = find(overlay, 'spotlight.input');
  const list = find(overlay, 'spotlight.list');

  // site mode ships a global cross-page index; single files search themselves
  const global = globalSearchDocs();
  const pageByDoc = new Map<string, string>();
  let docs: SearchDoc[];
  if (global) {
    docs = global.map((g) => {
      pageByDoc.set(g.id, g.page);
      const doc: SearchDoc = { id: g.id, name: g.name };
      if (g.role !== undefined) doc.role = g.role;
      if (g.zone !== undefined) doc.zone = g.zone;
      if (g.tier !== undefined) doc.tier = g.tier;
      if (g.ip !== undefined) doc.ip = g.ip;
      return doc;
    });
  } else {
    docs = data.devices.map((d) => {
      const doc: SearchDoc = { id: d.id, name: d.name, extra: d.interfaces.map((i) => i.name) };
      if (d.role !== undefined) doc.role = d.role;
      if (d.zone !== undefined) doc.zone = d.zone;
      if (d.tier !== undefined) doc.tier = d.tier;
      if (d.mgmtIp !== undefined) doc.ip = d.mgmtIp;
      return doc;
    });
  }
  const subOf = new Map<string, string>();
  if (global) {
    for (const g of global) subOf.set(g.id, [g.ip, g.zone, g.tier].filter(Boolean).join(' · '));
  } else {
    for (const d of data.devices) subOf.set(d.id, [d.mgmtIp, d.zone, d.tier].filter(Boolean).join(' · '));
  }
  const nameOf = new Map(docs.map((d) => [d.id, d.name]));
  const goTo = (id: string): void => {
    const page = pageByDoc.get(id);
    if (ctx !== undefined && (page === undefined || page === currentPage())) {
      const resolved = resolveNodeFor(ctx, id);
      if (resolved !== undefined) {
        selectDevice(ctx, resolved);
        return;
      }
    }
    go(`${rootPrefix()}${page ?? 'index.html'}#d=${encodeURIComponent(id)}`);
  };

  // ── command center (shadcn Command): grouped items — Devices, Navigation,
  // Actions — with icons and shortcut hints. Icons and behavior are sourced
  // from the live DOM (nav anchors, rail/zoom/export buttons), so the palette
  // always mirrors exactly what this page offers.
  interface Command {
    label: string;
    icon: string;
    shortcut?: string;
    keywords?: string;
    run: () => void;
  }
  // 16px Lucide icons for the View settings (the palette is their only home)
  const cic = (paths: string): string =>
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const CMD_IC = {
    moon: cic('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
    tag: cic(
      '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
    ),
    plug: cic('<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>'),
    pulse: cic(
      '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    ),
    map: cic(
      '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
    ),
    image: cic(
      '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    ),
    vector: cic('<circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M5 17A12 12 0 0 1 17 5"/>'),
  };
  /** View settings as commands, each showing its live value where a shortcut
   *  would sit; running one applies + persists it (the old icon rail's job). */
  const settingCommands = (): Command[] => {
    const root = rootEl();
    const cycle3 = (key: StorageName): string => {
      const order = ['auto', 'on', 'off'];
      return order[(order.indexOf(stored(key, 'auto')) + 1) % order.length]!;
    };
    const set = (key: StorageName, value: string): void => setViewSetting(ctx, key, value);
    const cmds: Command[] = [
      {
        label: 'Toggle theme',
        icon: CMD_IC.moon,
        shortcut: readRoot(root, 'theme') ?? 'dark',
        keywords: 'dark light mode appearance',
        run: () => set('theme', readRoot(root, 'theme') === 'light' ? 'dark' : 'light'),
      },
    ];
    if (ctx !== undefined) {
      if (ctx.data.devices.length > 0) {
        cmds.push({
          label: 'Device labels',
          icon: CMD_IC.tag,
          shortcut: stored('labels', 'auto'),
          keywords: 'names show hide cycle',
          run: () => set('labels', cycle3('labels')),
        });
      }
      const hasPorts =
        ctx.data.links.some((l) => Boolean(l.from.port || l.to.port)) ||
        ctx.data.devices.some((d) => Array.isArray(d.interfaces) && d.interfaces.length > 0);
      if (hasPorts) {
        cmds.push({
          label: 'Port labels',
          icon: CMD_IC.plug,
          shortcut: stored('ports', 'auto'),
          keywords: 'interfaces chips cycle',
          run: () => set('ports', cycle3('ports')),
        });
      }
      const hasMotion = ctx.data.links.some((l) => Boolean(l.animated));
      if (hasMotion) {
        cmds.push({
          label: 'Link motion',
          icon: CMD_IC.pulse,
          shortcut: stored('motion', 'on') !== 'off' ? 'on' : 'off',
          keywords: 'animation flow dashes',
          run: () => set('motion', stored('motion', 'on') !== 'off' ? 'off' : 'on'),
        });
      }
      const showMinimap = readRoot(root, 'minimap') !== 'off' && ctx.data.devices.length >= 2 && window.innerWidth >= 768; // the minimap is hidden on phones
      if (showMinimap) {
        cmds.push({
          label: 'Minimap',
          icon: CMD_IC.map,
          shortcut: stored('minimap', 'on') !== 'off' ? 'on' : 'off',
          keywords: 'overview map corner',
          run: () => set('minimap', stored('minimap', 'on') !== 'off' ? 'off' : 'on'),
        });
      }
    }
    return cmds;
  };

  const collectCommands = (): { nav: Command[]; actions: Command[]; view: Command[] } => {
    const nav: Command[] = [];
    for (const a of findAll(document, 'sidebar.navLink') as HTMLAnchorElement[]) {
      if (a.href === '') continue;
      nav.push({
        label: param(a, 'label') ?? a.querySelector('span')?.textContent ?? a.href,
        icon: a.querySelector('i')?.innerHTML ?? '',
        keywords: 'go to open page',
        run: () => {
          go(a.href);
        },
      });
    }
    const mac = /Mac|iP(hone|ad|od)/.test(navigator.platform);
    const actions: Command[] = [];
    const add = (btn: HTMLElement | undefined, label: string, opts: { shortcut?: string; keywords?: string } = {}): void => {
      if (!btn) return;
      const cmd: Command = { label, icon: btn.querySelector('svg')?.outerHTML ?? '', run: () => btn.click() };
      if (opts.shortcut !== undefined) cmd.shortcut = opts.shortcut;
      if (opts.keywords !== undefined) cmd.keywords = opts.keywords;
      actions.push(cmd);
    };
    const control = (id: OneHook): HTMLElement | undefined => maybe(document, id);
    add(control('camera.fit'), 'Fit view', { shortcut: 'F', keywords: 'zoom reset center' });
    add(control('camera.zoomIn'), 'Zoom in', { shortcut: '+' });
    add(control('camera.zoomOut'), 'Zoom out', { shortcut: '−' });
    add(findAll(document, 'sidebar.toggle')[0], 'Toggle sidebar', { shortcut: mac ? '⌘B' : 'Ctrl B', keywords: 'panel browse' });
    actions.push({
      label: 'Keyboard shortcuts',
      icon: cic('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>'),
      keywords: 'help keys guide hotkeys',
      run: openShortcutsGuide,
    });
    if (ctx !== undefined) {
      actions.push({
        label: 'Export image… (options & redaction)',
        icon: CMD_IC.image,
        keywords: 'download png svg redact privacy scale resolution',
        run: () => openExportDialog(ctx, 'png'),
      });
      actions.push({
        label: 'Export PNG',
        icon: CMD_IC.image,
        keywords: 'download image screenshot save',
        run: () => void exportPng(ctx),
      });
      actions.push({
        label: 'Export redacted PNG (Reddit / public)',
        icon: CMD_IC.image,
        keywords: 'privacy redact safe share scrub domain ip ssid',
        run: () => void exportPng(ctx, { redact: true }),
      });
      if (ctx.mode === 'svg') {
        actions.push({
          label: 'Export SVG',
          icon: CMD_IC.vector,
          keywords: 'download vector save',
          run: () => download(new Blob([standaloneSvg(ctx)], { type: 'image/svg+xml' }), `${fileStem(ctx)}.svg`),
        });
      }
    }
    return { nav, actions, view: settingCommands() };
  };

  type Entry = { kind: 'device'; id: string } | { kind: 'cmd'; cmd: Command };
  let flat: Entry[] = [];
  let active = 0;

  const clearSearchCanvas = (): void => {
    if (!ctx) return;
    ctx.stage.classList.remove('is-search-active');
    for (const el of ctx.nodeEls.values()) {
      el.classList.remove('is-search-match', 'is-search-dim');
    }
    if (ctx.mode === 'canvas' && ctx.engine) {
      ctx.engine.setSearchMatches(undefined);
    }
  };

  const updateSearchCanvas = (query: string, hits: Array<{ id: string }>): void => {
    if (!ctx) return;
    const q = query.trim();
    if (!q) {
      clearSearchCanvas();
      return;
    }
    const matched = new Set(hits.map((h) => h.id));
    ctx.stage.classList.add('is-search-active');
    for (const [id, el] of ctx.nodeEls) {
      if (matched.has(id)) {
        el.classList.add('is-search-match');
        el.classList.remove('is-search-dim');
      } else {
        el.classList.remove('is-search-match');
        el.classList.add('is-search-dim');
      }
    }
    if (ctx.mode === 'canvas' && ctx.engine) {
      ctx.engine.setSearchMatches(matched);
    }
  };

  const open = (): void => {
    overlay.hidden = false;
    tab.setAttribute('aria-expanded', 'true');
    input.value = '';
    render('');
    input.focus();
  };
  const close = (): void => {
    overlay.hidden = true;
    tab.setAttribute('aria-expanded', 'false');
    clearSearchCanvas();
  };
  const runEntry = (entry: Entry | undefined): void => {
    if (!entry) return;
    close();
    if (entry.kind === 'device') goTo(entry.id);
    else entry.cmd.run();
  };
  const render = (q: string): void => {
    const query = q.trim();
    const ql = query.toLowerCase();
    const matches = (c: Command): boolean =>
      query === '' || `${c.label} ${c.keywords ?? ''}`.toLowerCase().includes(ql);
    const { nav, actions, view } = collectCommands();
    const deviceHits = query === '' ? [] : searchDocs(query, docs);
    updateSearchCanvas(query, deviceHits);
    const navHits = nav.filter(matches);
    const actionHits = actions.filter(matches);
    const viewHits = view.filter(matches);

    flat = [];
    active = 0;
    let out = '';
    const heading = (label: string): string => `<li class="m-cmd-h">${label}</li>`;
    const sep = (): string => '<li class="m-cmd-s" aria-hidden="true"></li>';
    const item = (icon: string, name: string, right: string): string => {
      const idx = flat.length - 1;
      return `<li data-idx="${idx}" class="${idx === 0 ? 'active' : ''}"><span class="m-cmd-ic">${icon}</span><span class="m-hit-name">${html(name)}</span>${right}</li>`;
    };

    if (deviceHits.length > 0) {
      out += heading('Devices');
      for (const hit of deviceHits) {
        flat.push({ kind: 'device', id: hit.id });
        out += item('', nameOf.get(hit.id) ?? hit.id, `<span class="m-hit-sub">${html(subOf.get(hit.id) ?? '')}</span>`);
      }
    }
    for (const [label, cmds] of [
      ['Navigation', navHits],
      ['Actions', actionHits],
      ['View', viewHits],
    ] as const) {
      if (cmds.length === 0) continue;
      if (out !== '') out += sep();
      out += heading(label);
      for (const cmd of cmds) {
        flat.push({ kind: 'cmd', cmd });
        out += item(cmd.icon, cmd.label, cmd.shortcut !== undefined ? `<kbd class="m-cmd-kbd">${html(cmd.shortcut)}</kbd>` : '');
      }
    }
    if (flat.length === 0) {
      list.innerHTML = '<li class="m-empty">No results found.</li>';
      return;
    }
    list.innerHTML = out;
    for (const li of list.querySelectorAll<HTMLElement>('li[data-idx]')) {
      li.addEventListener('click', () => runEntry(flat[Number(li.dataset['idx'])]));
    }
  };
  const move = (delta: number): void => {
    const items = [...list.querySelectorAll<HTMLElement>('li[data-idx]')];
    if (items.length === 0) return;
    items[active]?.classList.remove('active');
    active = (active + delta + items.length) % items.length;
    items[active]!.classList.add('active');
    items[active]!.scrollIntoView({ block: 'nearest' });
  };

  input.addEventListener('input', () => render(input.value));
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown') (ev.preventDefault(), move(1));
    else if (ev.key === 'ArrowUp') (ev.preventDefault(), move(-1));
    else if (ev.key === 'Enter') runEntry(flat[active]);
    else if (ev.key === 'Escape') close();
  });
  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) close();
  });
  // every search button (command bar, camera controls, mobile bar) opens it
  for (const btn of findAll(document, 'search.open')) btn.addEventListener('click', open);
  addEventListener('keydown', (ev) => {
    if ((ev.key === 'k' && (ev.metaKey || ev.ctrlKey)) || (ev.key === '/' && !isTyping())) {
      ev.preventDefault();
      if (overlay.hidden) open();
      else close();
    }
  });
  return { isOpen: () => !overlay.hidden, set: (want) => (want ? open() : close()) };
}

// ─── menubar (shadcn Menubar; popovers share the DropdownMenu spec) ─────────

function fillAboutDialog(dlg: HTMLElement, ctx?: Ctx): void {
  const data: EmbeddedData = ctx?.data ?? loadData();

  const titleEl = find(dlg, 'about.title');
  const descEl = find(dlg, 'about.desc');
  const bodyEl = find(dlg, 'about.body');

  titleEl.textContent = data.name || 'Topology Diagram';
  descEl.textContent = data.description || '';
  descEl.hidden = !data.description;

  const author = data.author ?? data.titleBlock?.author;
  const revision = data.revision ?? data.titleBlock?.revision;
  const date = data.date ?? data.titleBlock?.date;
  const devCount = data.devices?.length ?? 0;
  const linkCount = data.links?.length ?? 0;
  const zoneCount = data.zonesCount ?? data.zones?.length ?? 0;

  const countsToken = [
    `${devCount} ${devCount === 1 ? 'device' : 'devices'}`,
    `${linkCount} ${linkCount === 1 ? 'link' : 'links'}`,
    zoneCount > 0 ? `${zoneCount} ${zoneCount === 1 ? 'zone' : 'zones'}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const revToken = revision
    ? /^(v\d|rev\b)/i.test(revision.trim())
      ? revision.trim()
      : `Rev ${revision.trim()}`
    : undefined;

  const chips: string[] = [`<span class="m-about-pill">${html(countsToken)}</span>`];
  if (revToken) chips.push(`<span class="m-about-pill m-about-mono">${html(revToken)}</span>`);
  if (author) chips.push(`<span class="m-about-pill">${html(author)}</span>`);
  if (date) chips.push(`<span class="m-about-pill m-about-mono">${html(date)}</span>`);

  const metaHtml = `<div class="m-about-meta">${chips.join('')}</div>`;

  let contentHtml = '';
  if (data.about) {
    if (typeof data.about === 'string') {
      contentHtml = `<div class="m-about-content">${renderMarkdownTable(data.about)}</div>`;
    } else if (typeof data.about === 'object') {
      const sections = Object.entries(data.about as Record<string, unknown>);
      contentHtml = `<div class="m-about-sections">${sections
        .map(([title, content]) => renderCustomSection(title, content))
        .join('')}</div>`;
    }
  } else {
    const specs: Record<string, string> = {
      Renderer: ctx ? (ctx.mode === 'canvas' ? 'Canvas 2D' : 'Vector SVG') : 'Inventory table',
      Schema: 'Marrow v2 declarative topology',
    };
    contentHtml =
      `<div class="m-about-sections">${renderCustomSection('Specifications', specs)}</div>` +
      `<p class="m-about-hint">Declare an <code>about:</code> block in your topology YAML to add architecture notes or operational runbooks.</p>`;
  }

  bodyEl.innerHTML = metaHtml + contentHtml;
}

function openAboutDialog(ctx?: Ctx): void {
  const dlg = find(document, 'about.dialog');
  fillAboutDialog(dlg, ctx);
  dlg.hidden = false;
}

function setupAboutDialog(): void {
  const dlg = find(document, 'about.dialog');
  find(dlg, 'about.close').addEventListener('click', () => {
    dlg.hidden = true;
  });
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.hidden = true;
  });
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !dlg.hidden) dlg.hidden = true;
  });
}

function openShortcutsGuide(): void {
  find(document, 'shortcuts.dialog').hidden = false;
}

function setupShortcutsDialog(): void {
  const dlg = find(document, 'shortcuts.dialog');
  find(dlg, 'shortcuts.close').addEventListener('click', () => {
    dlg.hidden = true;
  });
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.hidden = true;
  });
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !dlg.hidden) dlg.hidden = true;
  });
}

function setupMenubar(ctx: Ctx | undefined): Surface {
  const bar = find(document, 'menubar.root');
  const triggers = findAll(bar, 'menubar.trigger');
  // the phone tab bar's Menu: View, Export and Help in one popover
  const tab = find(document, 'mobile.menu');
  const pop = document.createElement('div');
  pop.className = 'm-ctxmenu m-menupop';
  pop.hidden = true;
  document.body.append(pop);
  let openMenu: Menu | 'all' | undefined;

  const CHECK =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  const mac = /Mac|iP(hone|ad|od)/.test(navigator.platform);
  const mod = mac ? '⌘' : 'Ctrl ';
  const item = (act: string, label: string, opts: { shortcut?: string; check?: boolean | string } = {}): string =>
    `<button class="m-ctx-item" data-act="${act}">` +
    `<span class="m-ctx-check">${opts.check === true ? CHECK : ''}</span>` +
    `<span class="m-ctx-label">${html(label)}</span>` +
    (typeof opts.check === 'string'
      ? `<kbd class="m-ctx-kbd">${html(opts.check)}</kbd>`
      : opts.shortcut !== undefined
        ? `<kbd class="m-ctx-kbd">${html(opts.shortcut)}</kbd>`
        : '') +
    `</button>`;
  const sep = (): string => '<div class="m-ctx-sep"></div>';

  const content = (menu: Menu | 'all'): string => {
    if (menu === 'all') return content('view') + sep() + content('export') + sep() + content('help');
    if (menu === 'view') {
      const stage = ctx !== undefined;
      const hasDevices = ctx !== undefined && ctx.data.devices.length > 0;
      const hasPorts =
        ctx !== undefined &&
        (ctx.data.links.some((l) => Boolean(l.from.port || l.to.port)) ||
          ctx.data.devices.some((d) => Array.isArray(d.interfaces) && d.interfaces.length > 0));
      const hasMotion = ctx !== undefined && ctx.data.links.some((l) => Boolean(l.animated));
      const showMinimap = ctx !== undefined && readRoot(rootEl(), 'minimap') !== 'off' && ctx.data.devices.length >= 2 && window.innerWidth >= 768; // the minimap is hidden on phones
      const hasAnyToggle = hasDevices || hasPorts || hasMotion || showMinimap;
      return (
        (stage
          ? item('fit', 'Fit view', { shortcut: 'F' }) +
            item('zoom-in', 'Zoom in', { shortcut: `${mod}+` }) +
            item('zoom-out', 'Zoom out', { shortcut: `${mod}−` }) +
            (hasAnyToggle ? sep() : '') +
            (hasDevices ? item('t-labels', 'Device labels', { check: stored('labels', 'auto') }) : '') +
            (hasPorts ? item('t-ports', 'Port labels', { check: stored('ports', 'auto') }) : '') +
            (hasMotion ? item('t-motion', 'Link motion', { check: stored('motion', 'on') !== 'off' }) : '') +
            (showMinimap ? item('t-minimap', 'Minimap', { check: stored('minimap', 'on') !== 'off' }) : '') +
            sep()
          : '') +
        item('t-theme', 'Theme', { check: readRoot(rootEl(), 'theme') ?? 'dark' })
      );
    }
    if (menu === 'export') {
      return (
        (ctx !== undefined
          ? item('export-dlg', 'Export image…') +
            item('png', 'Export PNG') +
            (ctx.mode === 'svg' ? item('svg', 'Export SVG') : '') +
            sep()
          : '') +
        item('print', 'Print…', { shortcut: `${mod}P` })
      );
    }
    return (
      item('guide', 'Keyboard shortcuts') +
      item('palette', 'Command center', { shortcut: `${mod}K` }) +
      sep() +
      item('about', 'About this diagram')
    );
  };

  const menuOf = (btn: HTMLElement): Menu => param(btn, 'menu') as Menu;
  const syncTriggers = (): void => {
    for (const b of triggers) b.classList.toggle('open', menuOf(b) === openMenu);
    tab.setAttribute('aria-expanded', String(openMenu === 'all'));
  };
  const close = (): void => {
    pop.hidden = true;
    openMenu = undefined;
    syncTriggers();
  };
  const openFor = (btn: HTMLElement): void => {
    openMenu = menuOf(btn);
    pop.innerHTML = content(openMenu);
    pop.hidden = false;
    const r = btn.getBoundingClientRect();
    pop.style.left = '0px';
    pop.style.top = '0px';
    const isOverlaySidebar = window.innerWidth <= 1024;
    if (isOverlaySidebar) {
      const sr = find(document, 'sidebar.panel').getBoundingClientRect();
      const minX = sr.width > 0 ? Math.max(8, sr.left + 10) : 12;
      const maxX = sr.width > 0 ? Math.max(minX, sr.right - pop.offsetWidth - 10) : innerWidth - pop.offsetWidth - 12;
      pop.style.left = `${Math.max(minX, Math.min(r.left, maxX))}px`;
      pop.style.top = `${Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 8)}px`;
    } else {
      pop.style.left = `${Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8))}px`;
      pop.style.top = `${Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 8)}px`;
    }
    syncTriggers();
  };
  const openAll = (): void => {
    openMenu = 'all';
    pop.innerHTML = content('all');
    pop.hidden = false;
    // right-aligned below the top-right mobile Menu (⋯) button, clamped inside viewport
    pop.style.left = '0px';
    pop.style.top = '0px';
    const r = tab.getBoundingClientRect();
    const anchorRight = r.right > 0 ? r.right : innerWidth - 10;
    const anchorBottom = r.bottom > 0 ? r.bottom : 52;
    pop.style.left = `${Math.max(8, Math.min(anchorRight - pop.offsetWidth, innerWidth - pop.offsetWidth - 8))}px`;
    pop.style.top = `${Math.max(8, Math.min(anchorBottom + 6, innerHeight - pop.offsetHeight - 8))}px`;
    syncTriggers();
  };

  for (const btn of triggers) {
    btn.addEventListener('click', () => {
      if (openMenu === menuOf(btn)) close();
      else openFor(btn);
    });
    // Menubar behavior: with a menu open, hovering a sibling trigger switches
    btn.addEventListener('mouseenter', () => {
      if (openMenu !== undefined && openMenu !== menuOf(btn)) openFor(btn);
    });
  }

  pop.addEventListener('click', (ev) => {
    const btn = (ev.target as Element).closest<HTMLButtonElement>('.m-ctx-item');
    if (!btn) return;
    const rerender = (): void => {
      if (openMenu !== undefined) pop.innerHTML = content(openMenu);
    };
    const cycle3 = (key: StorageName): void => {
      const order = ['auto', 'on', 'off'];
      setViewSetting(ctx, key, order[(order.indexOf(stored(key, 'auto')) + 1) % order.length]!);
      rerender();
    };
    const flip = (key: StorageName): void => {
      setViewSetting(ctx, key, stored(key, 'on') !== 'off' ? 'off' : 'on');
      rerender();
    };
    switch (btn.dataset['act']) {
      case 'fit': close(); ctx?.camera.fit(true); break;
      case 'zoom-in': close(); if (ctx) zoomCenter(ctx, 1.35); break;
      case 'zoom-out': close(); if (ctx) zoomCenter(ctx, 1 / 1.35); break;
      case 't-labels': cycle3('labels'); break;
      case 't-ports': cycle3('ports'); break;
      case 't-motion': flip('motion'); break;
      case 't-minimap': flip('minimap'); break;
      case 't-theme':
        setViewSetting(ctx, 'theme', readRoot(rootEl(), 'theme') === 'light' ? 'dark' : 'light');
        rerender();
        break;
      case 'export-dlg': close(); if (ctx) openExportDialog(ctx, 'png'); break;
      case 'png': close(); if (ctx) void exportPng(ctx); break;
      case 'svg': close(); if (ctx) download(new Blob([standaloneSvg(ctx)], { type: 'image/svg+xml' }), `${fileStem(ctx)}.svg`); break;
      case 'print': close(); window.print(); break;
      case 'guide': close(); openShortcutsGuide(); break;
      case 'palette': close(); openPalette(); break;
      case 'about': close(); openAboutDialog(ctx); break;
    }
  });

  addEventListener('pointerdown', (ev) => {
    const t = ev.target as Node;
    if (!pop.hidden && !pop.contains(t) && !bar.contains(t) && !tab.contains(t)) close();
  }, true);
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !pop.hidden) close();
  });
  return { isOpen: () => openMenu === 'all', set: (want) => (want ? openAll() : close()) };
}

// ─── context menu (shadcn ContextMenu) ──────────────────────────────────────
// Right-click a node → device actions; right-click empty stage → view menu.
// Checkbox/cycle rows re-render in place instead of closing, like Radix
// checkbox items commonly do.

function setupContextMenu(ctx: Ctx): void {
  const menu = document.createElement('div');
  menu.className = 'm-ctxmenu';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  document.body.append(menu);
  let forNode: string | undefined;
  let forEdge: DataLink | undefined;

  const ic = (paths: string): string =>
    `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const IC = {
    check: ic('<path d="M20 6 9 17l-5-5"/>'),
    inspect: ic('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/>'),
    neighbors: ic('<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.6 8.6 15.4 15.4"/>'),
    center: ic('<circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>'),
    copy: ic('<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'),
    ext: ic('<path d="M7 7h10v10"/><path d="M7 17 17 7"/>'),
    fit: ic('<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>'),
    zoomIn: ic('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/>'),
    zoomOut: ic('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M8 11h6"/>'),
    export: ic('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>'),
    cmd: ic('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
    info: ic('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
    arrow: ic('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
  };
  const mac = /Mac|iP(hone|ad|od)/.test(navigator.platform);
  const mod = mac ? '⌘' : 'Ctrl+';

  const item = (
    act: string,
    label: string,
    opts: { icon?: string; shortcut?: string; check?: boolean | string; disabled?: boolean } = {},
  ): string =>
    `<button class="m-ctx-item${opts.disabled ? ' disabled' : ''}" role="menuitem" data-act="${act}" ${opts.disabled ? 'disabled' : ''}>` +
    `<span class="m-ctx-check">${opts.check === true ? IC.check : (opts.icon ?? '')}</span>` +
    `<span class="m-ctx-label">${html(label)}</span>` +
    (typeof opts.check === 'string'
      ? `<kbd class="m-ctx-kbd">${html(opts.check)}</kbd>`
      : opts.shortcut !== undefined
        ? `<span class="m-ctx-shortcut">${html(opts.shortcut)}</span>`
        : '') +
    `</button>`;
  const sep = (): string => '<div class="m-ctx-sep" role="separator"></div>';

  const render = (): void => {
    if (forNode !== undefined) {
      const d = ctx.deviceById.get(forNode);
      if (!d) return;
      const hasPage = devicePageIds(ctx.data).includes(d.id) && currentPage() !== `devices/${d.id}.html`;
      const nCount = (ctx.linksByDevice.get(d.id) ?? []).length;
      const statusCls = cssSafe(d.status || 'unknown');
      const canCompare = Boolean(ctx.selected && ctx.selected !== d.id);
      menu.innerHTML =
        `<div class="m-ctx-title"><div class="m-ctx-title-row"><i class="m-ctx-dot m-status-${statusCls}"></i><span>${html(d.name)}</span></div><small>${html([d.mgmtIp, d.role ?? d.tier].filter(Boolean).join(' · ') || d.id)}</small></div>` +
        sep() +
        item('open', 'Inspect overview', { icon: IC.inspect, shortcut: '↵' }) +
        (canCompare ? item('compare', 'Compare in split', { icon: IC.inspect, shortcut: '⇧Click' }) : '') +
        (nCount > 0 ? item('neighbors', `Inspect neighbors (${nCount})`, { icon: IC.neighbors }) : '') +
        item('fly', 'Center in view', { icon: IC.center }) +
        (hasPage ? item('page', 'Open device page', { icon: IC.ext }) : '') +
        sep() +
        (d.mgmtIp !== undefined ? item('copy-ip', `Copy IP (${d.mgmtIp})`, { icon: IC.copy }) : '') +
        item('copy-id', `Copy ID (${d.id})`, { icon: IC.copy });
    } else if (forEdge !== undefined) {
      const l = forEdge;
      const fromName = ctx.deviceById.get(l.from.device)?.name ?? l.from.device;
      const toName = ctx.deviceById.get(l.to.device)?.name ?? l.to.device;
      const ports = [l.from.port, l.to.port].filter(Boolean).join(' → ');
      const sub = [ports, l.speed, l.mode, l.vlans ? `v${l.vlans}` : ''].filter(Boolean).join(' · ');
      menu.innerHTML =
        `<div class="m-ctx-title"><div class="m-ctx-title-row"><span>${html(fromName)} ↔ ${html(toName)}</span></div>${sub ? `<small>${html(sub)}</small>` : ''}</div>` +
        sep() +
        item('edge-open', 'Inspect link details', { icon: IC.inspect, shortcut: '↵' }) +
        item('edge-compare', 'Compare both endpoints', { icon: IC.inspect }) +
        item('edge-from', `Select ${fromName}`, { icon: IC.arrow }) +
        item('edge-to', `Select ${toName}`, { icon: IC.arrow }) +
        (ports ? sep() + item('copy-ports', `Copy ports (${ports})`, { icon: IC.copy }) : '');
    } else {
      const hasDevices = ctx.data.devices.length > 0;
      const hasPorts =
        ctx.data.links.some((l) => Boolean(l.from.port || l.to.port)) ||
        ctx.data.devices.some((d) => Array.isArray(d.interfaces) && d.interfaces.length > 0);
      const hasMotion = ctx.data.links.some((l) => Boolean(l.animated));
      const showMinimap = readRoot(rootEl(), 'minimap') !== 'off' && ctx.data.devices.length >= 2 && window.innerWidth >= 768;
      const hasAnyToggle = hasDevices || hasPorts || hasMotion || showMinimap;
      menu.innerHTML =
        item('fit', 'Fit diagram to view', { icon: IC.fit, shortcut: 'F' }) +
        item('zoom-in', 'Zoom in', { icon: IC.zoomIn, shortcut: `${mod}+` }) +
        item('zoom-out', 'Zoom out', { icon: IC.zoomOut, shortcut: `${mod}−` }) +
        (hasAnyToggle ? sep() : '') +
        (hasDevices ? item('t-labels', 'Device labels', { check: stored('labels', 'auto') }) : '') +
        (hasPorts ? item('t-ports', 'Port chips', { check: stored('ports', 'auto') }) : '') +
        (hasMotion ? item('t-motion', 'Link flow motion', { check: stored('motion', 'on') !== 'off' }) : '') +
        (showMinimap ? item('t-minimap', 'Minimap', { check: stored('minimap', 'on') !== 'off' }) : '') +
        sep() +
        item('export-dlg', 'Export image…', { icon: IC.export }) +
        item('png', 'Quick export PNG', { icon: IC.export }) +
        (ctx.mode === 'svg' ? item('svg', 'Quick export SVG', { icon: IC.export }) : '') +
        sep() +
        item('palette', 'Command center', { icon: IC.cmd, shortcut: `${mod}K` }) +
        item('about', 'About this diagram', { icon: IC.info });
    }
  };

  const close = (): void => {
    menu.hidden = true;
    forNode = undefined;
    forEdge = undefined;
  };
  const openAt = (x: number, y: number): void => {
    render();
    menu.hidden = false;
    menu.style.left = '0px';
    menu.style.top = '0px';
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    menu.style.left = `${Math.max(8, Math.min(x, innerWidth - w - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(y, innerHeight - h - 8))}px`;
  };

  ctx.stage.addEventListener('contextmenu', (ev) => {
    if (window.innerWidth < 768) return;
    ev.preventDefault();
    forNode = undefined;
    forEdge = undefined;
    if (ctx.mode === 'svg') {
      const nodeEl = (ev.target as Element).closest<SVGGElement>(STAGE_HOOKS.node);
      if (nodeEl) {
        forNode = nodeEl.getAttribute(STAGE_ATTR.node) ?? undefined;
      } else {
        const edgeEl = (ev.target as Element).closest<SVGElement>(STAGE_HOOKS.edgeBound);
        const edgeId = edgeEl?.getAttribute(STAGE_ATTR.edge);
        if (edgeId) forEdge = ctx.data.links.find((l) => l.id === edgeId);
      }
    } else {
      forNode = hitNode(ctx, ev)?.id;
      if (!forNode && ctx.engine) {
        const w = toWorld(ctx, ev);
        const hitEdge = ctx.engine.edgeAt(w.x, w.y, 8 / ctx.camera.get().k);
        if (hitEdge) forEdge = ctx.data.links.find((l) => l.id === hitEdge.id);
      }
    }
    openAt(ev.clientX, ev.clientY);
  });

  menu.addEventListener('click', (ev) => {
    const btn = (ev.target as Element).closest<HTMLButtonElement>('.m-ctx-item');
    if (!btn || btn.disabled) return;
    const id = forNode;
    const edge = forEdge;
    const cycle3 = (key: StorageName): void => {
      const order = ['auto', 'on', 'off'];
      setViewSetting(ctx, key, order[(order.indexOf(stored(key, 'auto')) + 1) % order.length]!);
      render();
    };
    const flip = (key: StorageName): void => {
      setViewSetting(ctx, key, stored(key, 'on') !== 'off' ? 'off' : 'on');
      render();
    };
    switch (btn.dataset['act']) {
      case 'open': close(); if (id !== undefined) selectDevice(ctx, id, false); break;
      case 'compare': close(); if (id !== undefined) selectDevice(ctx, id, false, true); break;
      case 'edge-compare':
        close();
        if (edge !== undefined) {
          const a = resolveNodeFor(ctx, edge.from.device);
          const b = resolveNodeFor(ctx, edge.to.device);
          if (a !== undefined) selectDevice(ctx, a, false, false);
          if (b !== undefined && b !== a) selectDevice(ctx, b, false, true);
        }
        break;
      case 'neighbors':
        close();
        if (id !== undefined) {
          selectDevice(ctx, id, false);
          activateInspectorTab(find(document, 'inspector.panel'), 'neighbors');
        }
        break;
      case 'fly': close(); if (id !== undefined) selectDevice(ctx, id, true); break;
      case 'page': close(); if (id !== undefined) go(`${rootPrefix()}devices/${encodeURIComponent(id)}.html#d=${encodeURIComponent(id)}`); break;
      case 'copy-id': close(); if (id !== undefined) void navigator.clipboard?.writeText(id); break;
      case 'copy-ip': close(); if (id !== undefined) void navigator.clipboard?.writeText(ctx.deviceById.get(id)?.mgmtIp ?? ''); break;
      case 'edge-open': close(); if (edge) selectLink(ctx, edge, false); break;
      case 'edge-from': close(); if (edge) selectDevice(ctx, edge.from.device, false); break;
      case 'edge-to': close(); if (edge) selectDevice(ctx, edge.to.device, false); break;
      case 'copy-ports':
        close();
        if (edge) void navigator.clipboard?.writeText([edge.from.port, edge.to.port].filter(Boolean).join(' -> '));
        break;
      case 'fit': close(); ctx.camera.fit(true); break;
      case 'zoom-in': close(); zoomCenter(ctx, 1.35); break;
      case 'zoom-out': close(); zoomCenter(ctx, 1 / 1.35); break;
      case 't-labels': cycle3('labels'); break;
      case 't-ports': cycle3('ports'); break;
      case 't-motion': flip('motion'); break;
      case 't-minimap': flip('minimap'); break;
      case 'export-dlg': close(); openExportDialog(ctx, 'png'); break;
      case 'png': close(); void exportPng(ctx); break;
      case 'svg': close(); download(new Blob([standaloneSvg(ctx)], { type: 'image/svg+xml' }), `${fileStem(ctx)}.svg`); break;
      case 'palette': close(); openPalette(); break;
      case 'about': close(); openAboutDialog(ctx); break;
    }
  });

  // Keyboard navigation inside open context menu (ArrowDown / ArrowUp / Escape)
  addEventListener('keydown', (ev) => {
    if (menu.hidden) return;
    if (ev.key === 'Escape') {
      close();
      return;
    }
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      const items = [...menu.querySelectorAll<HTMLButtonElement>('.m-ctx-item')].filter((b) => !b.disabled);
      if (items.length === 0) return;
      const idx = items.indexOf(document.activeElement as HTMLButtonElement);
      const next = ev.key === 'ArrowDown' ? (idx + 1) % items.length : (idx <= 0 ? items.length - 1 : idx - 1);
      items[next]?.focus();
    }
  });

  // dismissal: click-away, wheel/pan, viewport resize
  addEventListener('pointerdown', (ev) => {
    if (!menu.hidden && !menu.contains(ev.target as Node)) close();
  }, true);
  ctx.stage.addEventListener('wheel', () => close(), { passive: true });
  addEventListener('resize', () => close());
}

// ─── svg edge tooltip ───────────────────────────────────────────────────────

function setupTooltipSvg(ctx: Ctx): void {
  const tip = find(document, 'stage.tooltip');
  ctx.svg!.addEventListener('pointermove', (ev) => {
    const edge = (ev.target as Element).closest<SVGElement>(STAGE_HOOKS.edgeBound);
    if (!edge) {
      tip.hidden = true;
      return;
    }
    const edgeId = edge.getAttribute(STAGE_ATTR.edge);
    const link = ctx.data.links.find((l) => l.id === edgeId);
    const from = (link ? ctx.deviceById.get(link.from.device)?.name ?? link.from.device : edge.getAttribute(STAGE_ATTR.from)) ?? '';
    const to = (link ? ctx.deviceById.get(link.to.device)?.name ?? link.to.device : edge.getAttribute(STAGE_ATTR.to)) ?? '';
    const meta = link
      ? [link.from.port, link.to.port, link.speed, link.kind, link.mode].filter(Boolean).join(' · ')
      : edge.getAttribute(STAGE_ATTR.meta) ?? '';
    tip.innerHTML = `<strong>${html(from)} ⟷ ${html(to)}</strong>${meta ? `<span>${html(meta)}</span>` : ''}`;
    const rect = ctx.stage.getBoundingClientRect();
    tip.style.left = `${ev.clientX - rect.left + 14}px`;
    tip.style.top = `${ev.clientY - rect.top + 14}px`;
    tip.hidden = false;
  });
  ctx.svg!.addEventListener('pointerleave', () => {
    tip.hidden = true;
  });
}

// ─── controls / theme / keyboard ────────────────────────────────────────────

function setupControls(ctx: Ctx): void {
  find(document, 'camera.fit').addEventListener('click', () => ctx.camera.fit(true));
  find(document, 'camera.zoomIn').addEventListener('click', () => zoomCenter(ctx, 1.35));
  find(document, 'camera.zoomOut').addEventListener('click', () => zoomCenter(ctx, 1 / 1.35));
}

// ─── export (dialog + ⌘K command center + quick export) ───────────────────

export interface ExportOptions {
  titleBlock?: boolean;
  legend?: boolean;
  networks?: boolean;
  forcePorts?: boolean;
  redact?: boolean;
  scale?: 1 | 2 | 3;
}

function openExportDialog(_ctx: Ctx, format: 'png' | 'svg' = 'png'): void {
  const dlg = find(document, 'export.dialog');
  const formatBtns = findAll(dlg, 'export.format');
  const scaleWrap = find(dlg, 'export.scaleWrap');
  const submitBtn = find(dlg, 'export.submit');
  for (const b of formatBtns) b.classList.toggle('active', param(b, 'value') === format);
  scaleWrap.hidden = format === 'svg';
  submitBtn.textContent = format === 'svg' ? 'Export SVG' : 'Export PNG';
  dlg.hidden = false;
}

function setupExportDialog(ctx: Ctx): void {
  const dlg = find(document, 'export.dialog');
  const closeBtn = find(dlg, 'export.close');
  const cancelBtn = find(dlg, 'export.cancel');
  const submitBtn = find(dlg, 'export.submit');
  const formatBtns = findAll(dlg, 'export.format');
  const scaleBtns = findAll(dlg, 'export.scale');
  const scaleWrap = find(dlg, 'export.scaleWrap');
  const redactInput = find(dlg, 'export.redact') as HTMLInputElement;
  const titleInput = find(dlg, 'export.titleBlock') as HTMLInputElement;
  const legendInput = find(dlg, 'export.legend') as HTMLInputElement;
  const networksInput = find(dlg, 'export.networks') as HTMLInputElement;
  const portsInput = find(dlg, 'export.ports') as HTMLInputElement;
  if (ctx.data.profile === 'wan-lab') portsInput.checked = true;

  // Hide SVG option if running in Canvas scale tier
  for (const b of formatBtns) {
    if (param(b, 'value') === 'svg' && ctx.mode !== 'svg') b.hidden = true;
  }
  if (!ctx.data.networks || ctx.data.networks.length === 0) {
    const row = networksInput.parentElement;
    if (row) row.hidden = true;
  }

  let currentFormat: 'png' | 'svg' = 'png';
  let currentScale: 1 | 2 | 3 = 2;

  const close = (): void => {
    dlg.hidden = true;
  };
  closeBtn.addEventListener('click', close);
  cancelBtn.addEventListener('click', close);
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) close();
  });
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !dlg.hidden) close();
  });

  dlg.addEventListener('click', (ev) => {
    const fBtn = closestHook(ev.target, 'export.format');
    if (fBtn) {
      currentFormat = param(fBtn, 'value') === 'svg' ? 'svg' : 'png';
      for (const b of formatBtns) b.classList.toggle('active', b === fBtn);
      scaleWrap.hidden = currentFormat === 'svg';
      submitBtn.textContent = currentFormat === 'svg' ? 'Export SVG' : 'Export PNG';
      return;
    }
    const sBtn = closestHook(ev.target, 'export.scale');
    if (sBtn) {
      const raw = Number(param(sBtn, 'value'));
      currentScale = raw === 1 || raw === 3 ? raw : 2;
      for (const b of scaleBtns) b.classList.toggle('active', b === sBtn);
    }
  });

  submitBtn.addEventListener('click', () => {
    const opts: ExportOptions = {
      titleBlock: titleInput.checked,
      legend: legendInput.checked,
      networks: networksInput.checked,
      forcePorts: portsInput.checked,
      redact: redactInput.checked,
      scale: currentScale,
    };
    const suffix = opts.redact ? '-redacted' : '';
    close();
    if (currentFormat === 'svg' && ctx.mode === 'svg') {
      download(
        new Blob([standaloneSvg(ctx, opts)], { type: 'image/svg+xml' }),
        `${fileStem(ctx)}${suffix}.svg`,
      );
    } else {
      void exportPng(ctx, opts);
    }
  });
}

function setupNetworkFilter(ctx: Ctx): void {
  const buttons = findAll(document, 'sidebar.network');
  if (buttons.length === 0) return;

  const netById = new Map((ctx.data.networks ?? []).map((n) => [n.id, n]));
  let activeId: string | undefined;

  const linkMatchesNetwork = (l: DataLink, net: NetworkDef): boolean => {
    if (l.network === net.id) return true;
    if (net.vlan === undefined) return false;
    if (l.nativeVlan === net.vlan) return true;
    if (!l.vlans) return false;
    for (const part of l.vlans.split(',')) {
      const trimmed = part.trim();
      if (/^\d+$/.test(trimmed) && Number(trimmed) === net.vlan) return true;
      const range = /^(\d+)\s*-\s*(\d+)$/.exec(trimmed);
      if (range && net.vlan >= Number(range[1]) && net.vlan <= Number(range[2])) return true;
    }
    return false;
  };

  const clear = (): void => {
    activeId = undefined;
    for (const b of buttons) b.classList.remove('active');
    ctx.stage.classList.remove('focus-mode');
    for (const el of ctx.nodeEls.values()) el.classList.remove('is-focus', 'is-adj');
    for (const el of ctx.edgeEls.values()) el.classList.remove('is-path');
    ctx.engine?.setFocus(undefined);
  };

  const apply = (netId: string): void => {
    const net = netById.get(netId);
    if (!net) return;
    activeId = netId;
    for (const b of buttons) b.classList.toggle('active', param(b, 'id') === netId);

    const matchedEdges = new Set<string>();
    const matchedNodes = new Set<string>();
    for (const l of ctx.data.links) {
      if (linkMatchesNetwork(l, net)) {
        matchedEdges.add(l.id);
        matchedNodes.add(l.from.device);
        matchedNodes.add(l.to.device);
      }
    }
    // Also match devices whose interfaces carry this VLAN
    if (net.vlan !== undefined) {
      for (const d of ctx.data.devices) {
        if (d.interfaces?.some((i) => i.vlan === net.vlan)) matchedNodes.add(d.id);
      }
    }

    if (ctx.mode === 'svg') {
      ctx.stage.classList.add('focus-mode');
      for (const [id, el] of ctx.nodeEls) {
        el.classList.toggle('is-adj', matchedNodes.has(id));
        el.classList.remove('is-focus');
      }
      for (const [id, el] of ctx.edgeEls) {
        el.classList.toggle('is-path', matchedEdges.has(id));
      }
    } else if (ctx.engine) {
      const first = [...matchedNodes][0] ?? '';
      ctx.engine.setFocus({ focus: first, adjacent: matchedNodes, edges: matchedEdges });
    }
  };

  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      const id = param(btn, 'id');
      if (!id) return;
      if (activeId === id) clear();
      else apply(id);
    });
  }
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && activeId !== undefined) clear();
  });
}

function fileStem(ctx: Ctx): string {
  return ctx.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'topology';
}

function renderNetworksBlock(
  networks: readonly NetworkDef[],
  x: number,
  y: number,
  maxW: number,
  redactor?: Redactor,
): { svg: string; width: number; height: number } {
  if (!networks.length || maxW < 180) return { svg: '', width: 0, height: 0 };
  const scrub = (s: string): string => (redactor ? redactor.text(s) : s);
  const items = networks.slice(0, 8);
  const cols = items.length > 4 && maxW >= 420 ? 2 : 1;
  const colW = Math.min(240, Math.floor((maxW - 24) / cols));
  const rowH = 18;
  const rows = Math.ceil(items.length / cols);
  const boxW = cols * colW + 24;
  const boxH = 26 + rows * rowH + 8;

  let svg =
    `<g class="m-blueprint-networks">` +
    `<rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="8" fill="var(--bg-raise, #18181b)" stroke="var(--line-strong, #3f3f46)" stroke-width="1"/>` +
    `<text x="${x + 10}" y="${y + 16}" font-size="9" font-weight="600" fill="var(--ink-dim, #a1a1aa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">Networks &amp; VLANs</text>`;

  items.forEach((net, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const ex = x + 12 + col * colW;
    const ey = y + 26 + row * rowH + 8;
    const tag = net.vlan !== undefined ? `VLAN ${net.vlan}` : net.id.toUpperCase();
    const label = scrub(net.name);
    const cidr = net.cidr ? scrub(net.cidr) : '';
    const labelX = ex + Math.max(56, Math.ceil(15 + tag.length * 5.6));

    svg +=
      `<rect x="${ex}" y="${ey - 6}" width="4" height="11" rx="2" fill="${html(net.color)}"/>` +
      `<text x="${ex + 9}" y="${ey + 3}" font-size="8.5" font-weight="700" fill="${html(net.color)}" font-family="JetBrains Mono, ui-monospace, monospace">${html(tag)}</text>` +
      `<text x="${labelX}" y="${ey + 3}" font-size="9.5" font-weight="600" fill="var(--ink, #fafafa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">${html(label)}</text>` +
      (cidr
        ? `<text x="${ex + colW - 10}" y="${ey + 3}" text-anchor="end" font-size="8.5" fill="var(--ink-dim, #a1a1aa)" font-family="JetBrains Mono, ui-monospace, monospace">${html(cidr)}</text>`
        : '');
  });

  svg += `</g>`;
  return { svg, width: boxW, height: boxH };
}

function renderTitleBlock(
  tb: DataTitleBlock,
  x: number,
  y: number,
  w: number = 320,
  h: number = 74,
  redactor?: Redactor,
): string {
  const scrub = (s: string): string => (redactor ? redactor.text(s) : s);
  const title = scrub(tb.title || 'Network Architecture');
  const author = scrub(tb.author || 'Marrow Studio');
  const revision = tb.revision || 'v2.0';
  const date = tb.date || new Date().toISOString().slice(0, 10);
  const logo = tb.logo
    ? `<text x="${x + 12}" y="${y + 15}" font-size="10" font-weight="700" fill="var(--m-accent, #19A9B8)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">${html(scrub(tb.logo))}</text>`
    : '';

  return (
    `<g class="m-blueprint-titleblock">` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="var(--bg-raise, #18181b)" stroke="var(--line-strong, #3f3f46)" stroke-width="1"/>` +
    `<path d="M ${x} ${y + 24} h ${w}" stroke="var(--line, #27272a)" stroke-width="1"/>` +
    `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="22" rx="7" fill="var(--panel, #141416)" opacity="0.6"/>` +
    (logo || `<text x="${x + 10}" y="${y + 16}" font-size="10" font-weight="600" fill="var(--ink, #fafafa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">Marrow network blueprint</text>`) +
    `<path d="M ${x + Math.round(w * 0.58)} ${y + 24} v ${h - 24}" stroke="var(--line, #27272a)" stroke-width="1"/>` +
    `<path d="M ${x} ${y + 49} h ${w}" stroke="var(--line, #27272a)" stroke-width="1"/>` +
    `<text x="${x + 10}" y="${y + 35}" font-size="8" font-weight="500" fill="var(--ink-dim, #a1a1aa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">Title</text>` +
    `<text x="${x + 10}" y="${y + 46}" font-size="10.5" font-weight="600" fill="var(--ink, #fafafa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">${html(title)}</text>` +
    `<text x="${x + Math.round(w * 0.58) + 8}" y="${y + 35}" font-size="8" font-weight="500" fill="var(--ink-dim, #a1a1aa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">Date</text>` +
    `<text x="${x + Math.round(w * 0.58) + 8}" y="${y + 46}" font-size="9.5" fill="var(--ink, #fafafa)" font-family="JetBrains Mono, ui-monospace, monospace">${html(date)}</text>` +
    `<text x="${x + 10}" y="${y + 60}" font-size="8" font-weight="500" fill="var(--ink-dim, #a1a1aa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">Author</text>` +
    `<text x="${x + 10}" y="${y + 70}" font-size="9.5" fill="var(--ink, #fafafa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">${html(author)}</text>` +
    `<text x="${x + Math.round(w * 0.58) + 8}" y="${y + 60}" font-size="8" font-weight="500" fill="var(--ink-dim, #a1a1aa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">Revision</text>` +
    `<text x="${x + Math.round(w * 0.58) + 8}" y="${y + 70}" font-size="9.5" font-weight="700" fill="var(--m-accent, #19A9B8)" font-family="JetBrains Mono, ui-monospace, monospace">${html(revision)}</text>` +
    `</g>`
  );
}

function renderAutoLegend(
  links: DataLink[],
  x: number,
  y: number,
  maxW: number,
): { svg: string; width: number; height: number } {
  if (!links.length) return { svg: '', width: 0, height: 0 };

    interface LegendEntry {
    label: string;
    mode?: string;
    kind?: string;
    speed?: string;
    color?: string;
    status: string;
  }
  const seen = new Set<string>();
  const entries: LegendEntry[] = [];

  for (const l of links) {
    const mode = l.mode ?? (l.encap !== undefined ? 'tunnel' : undefined);
    const key = `${mode ?? 'default'}:${l.kind ?? ''}:${l.speed ?? ''}:${l.color ?? ''}:${l.status}`;
    if (!seen.has(key)) {
      seen.add(key);
      const parts = [
        mode ? (mode.charAt(0).toUpperCase() + mode.slice(1)) : undefined,
        l.speed,
        l.kind ? (l.kind.charAt(0).toUpperCase() + l.kind.slice(1)) : undefined,
      ].filter(Boolean);
      entries.push({
        label: parts.length > 0 ? parts.join(' · ') : 'Standard Link',
        mode,
        kind: l.kind,
        speed: l.speed,
        ...(l.color !== undefined ? { color: l.color } : {}),
        status: l.status,
      });
    }
  }

  const displayEntries = entries.slice(0, 6);
  const cols = displayEntries.length > 3 ? 2 : 1;
  const colW = Math.min(220, Math.floor((maxW - 30) / cols));
  const rowH = 18;
  const rows = Math.ceil(displayEntries.length / cols);
  const legendW = cols * colW + 24;
  const legendH = 26 + rows * rowH + 8;

  let content =
    `<g class="m-blueprint-legend">` +
    `<rect x="${x}" y="${y}" width="${legendW}" height="${legendH}" rx="8" fill="var(--bg-raise, #18181b)" stroke="var(--line-strong, #3f3f46)" stroke-width="1"/>` +
    `<text x="${x + 10}" y="${y + 16}" font-size="9" font-weight="600" fill="var(--ink-dim, #a1a1aa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">Topology legend</text>`;

  displayEntries.forEach((entry, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const ex = x + 12 + col * colW;
    const ey = y + 26 + row * rowH + 8;

    const mode = entry.mode;
    const cls = edgeClasses({
      status: entry.status,
      ...(entry.speed !== undefined ? { speed: entry.speed } : {}),
      ...(entry.kind !== undefined ? { kind: entry.kind } : {}),
      ...(mode !== undefined ? { mode } : {}),
    });
    const lineX1 = ex;
    const lineX2 = ex + 32;
    const colorStyle = entry.color !== undefined ? ` style="--edge:${html(entry.color)}"` : '';

    const baseLine = `<line x1="${lineX1}" y1="${ey}" x2="${lineX2}" y2="${ey}" class="${cls}"${colorStyle}/>`;
    const railLine = mode === 'trunk' ? `<line x1="${lineX1}" y1="${ey}" x2="${lineX2}" y2="${ey}" class="m-edge-rail"/>` : '';

    content +=
      baseLine +
      railLine +
      `<text x="${lineX2 + 8}" y="${ey + 3.5}" font-size="9.5" fill="var(--ink, #fafafa)" font-family="Figtree, ui-sans-serif, system-ui, sans-serif">${html(entry.label)}</text>`;
  });

  content += `</g>`;
  return { svg: content, width: legendW, height: legendH };
}

function computeExportDimensions(
  ctx: Ctx,
  options?: ExportOptions,
): {
  origW: number;
  origH: number;
  totalW: number;
  totalH: number;
  showTitle: boolean;
  showLegend: boolean;
  showNetworks: boolean;
  forcePorts: boolean;
  hasBlueprint: boolean;
} {
  const { w: origW, h: origH } = sceneSizeOf(ctx.svg!, 100);
  const modular = parseModularParams(location.search, location.hash);
  const showTitle = options?.titleBlock ?? (modular.exportTitle !== 'off');
  const showLegend = (options?.legend ?? (modular.exportLegend !== 'off')) && ctx.data.links.length > 0;
  const showNetworks = (options?.networks ?? true) && Boolean(ctx.data.networks && ctx.data.networks.length > 0);
  const defaultPorts = ctx.data.profile === 'wan-lab' ? modular.exportPorts !== 'off' : modular.exportPorts === 'on';
  const forcePorts = options?.forcePorts ?? defaultPorts;
  const hasBlueprint = showTitle || showLegend || showNetworks;
  const netRows = showNetworks ? Math.min(ctx.data.networks!.length, 8) : 0;
  const minW = hasBlueprint ? (showNetworks ? 920 : 720) : origW;
  const totalW = Math.max(origW, minW);
  const netCols = netRows > 4 ? 2 : 1;
  const netBoxH = showNetworks ? 34 + Math.ceil(netRows / netCols) * 18 : 0;
  const blueprintMargin = hasBlueprint ? Math.max(112, netBoxH + 34) : 0;
  const totalH = origH + blueprintMargin;
  return { origW, origH, totalW, totalH, showTitle, showLegend, showNetworks, forcePorts, hasBlueprint };
}

/** Rebuild the diagram as a self-contained SVG document with modular blueprint chrome. */
function standaloneSvg(ctx: Ctx, options?: ExportOptions): string {
  const svg = ctx.svg!;
  const theme = readRoot(rootEl(), 'theme') ?? 'dark';
  const { origH, totalW, totalH, showTitle, showLegend, showNetworks, forcePorts, hasBlueprint } =
    computeExportDimensions(ctx, options);
  const redactor = options?.redact
    ? createRedactor(
        ctx.data.links.map((l) => l.ssid).filter((s): s is string => typeof s === 'string' && s.trim() !== ''),
      )
    : undefined;

  let css = '';
  try {
    css = [...document.styleSheets]
      .flatMap((sheet) => {
        try {
          return [...sheet.cssRules].map((r) => r.cssText);
        } catch {
          return [];
        }
      })
      .join('\n');
  } catch {
    /* stylesheet unavailable — export still renders with UA defaults */
  }

  if (forcePorts) {
    css += '\n.m-portlabel { opacity: 1 !important; }\n';
  }

  // Clone and neutralize the live camera transform — export shows the WHOLE
  // scene at world coordinates (0..w, 0..h), not the current pan/zoom viewport.
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.querySelector(STAGE_HOOKS.camera)?.removeAttribute('transform');
  // drop transient interaction state so the export is a clean, settled frame
  for (const el of clone.querySelectorAll('.is-selected, .is-focus, .is-adj, .is-path')) {
    el.classList.remove('is-selected', 'is-focus', 'is-adj', 'is-path');
  }

  if (redactor) {
    for (const el of clone.querySelectorAll('text, title')) {
      if (el.textContent) el.textContent = redactor.text(el.textContent);
    }
    for (const el of clone.querySelectorAll('*')) {
      el.removeAttribute('data-meta');
      const aria = el.getAttribute('aria-label');
      if (aria) el.setAttribute('aria-label', redactor.text(aria));
    }
  }

  let blueprintOverlays = '';
  if (hasBlueprint) {
    // Dividing hairline
    blueprintOverlays += `<line x1="20" y1="${origH + 8}" x2="${totalW - 20}" y2="${origH + 8}" stroke="var(--line-strong, #3f3f46)" stroke-width="1" stroke-dasharray="4 4" opacity="0.6"/>`;

    let leftCursor = 20;
    const rightLimit = showTitle ? totalW - 356 : totalW - 20;

    // Auto-Legend on left
    if (showLegend) {
      const legendMaxW = showNetworks ? Math.min(340, Math.floor((rightLimit - leftCursor) * 0.48)) : rightLimit - leftCursor;
      const legendRes = renderAutoLegend(ctx.data.links, leftCursor, origH + 18, legendMaxW);
      blueprintOverlays += legendRes.svg;
      leftCursor += legendRes.width + 16;
    }

    // Networks & VLANs card in middle/left
    if (showNetworks && ctx.data.networks) {
      const netRes = renderNetworksBlock(ctx.data.networks, leftCursor, origH + 18, rightLimit - leftCursor, redactor);
      blueprintOverlays += netRes.svg;
    }

    // Title Block on right
    if (showTitle) {
      const tb: DataTitleBlock = ctx.data.titleBlock ?? {
        title: ctx.data.name,
      };
      blueprintOverlays += renderTitleBlock(tb, totalW - 340, origH + 18, 320, 76, redactor);
    }
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" data-theme="${theme}" class="settled">` +
    `<style>${css}</style><rect width="${totalW}" height="${totalH}" style="fill: var(--bg)"/>` +
    clone.innerHTML +
    blueprintOverlays +
    `</svg>`
  );
}

async function exportPng(ctx: Ctx, options?: ExportOptions): Promise<void> {
  const suffix = options?.redact ? '-redacted' : '';
  if (ctx.mode === 'canvas') {
    ctx.engine!.exportBitmap().toBlob((blob) => {
      if (blob) download(blob, `${fileStem(ctx)}${suffix}.png`);
    }, 'image/png');
    return;
  }
  const svgText = standaloneSvg(ctx, options);
  const { totalW, totalH } = computeExportDimensions(ctx, options);
  const scale = options?.scale ?? 2;
  const w = totalW * scale;
  const h = totalH * scale;
  const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('svg rasterize failed'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d')!;
    g.drawImage(img, 0, 0, w, h);
    canvas.toBlob((blob) => {
      if (blob) download(blob, `${fileStem(ctx)}${suffix}.png`);
    }, 'image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Re-apply URL options after a `hashchange` (a host toggling an embedded diagram). */
function syncModularParams(ctx: Ctx): void {
  const opts = parseModularParams(location.search, location.hash);
  applyModularParams(rootEl(), opts);
  if (opts.inspector === 'off') find(document, 'inspector.panel').hidden = true;
  const minimap = find(document, 'minimap.root');
  if (opts.minimap === 'off') minimap.hidden = true;
  else if (opts.minimap === 'on' && ctx.data.devices.length >= 2) minimap.hidden = false;
}

function setupTheme(): void {
  const root = rootEl();
  const mql = matchMedia('(prefers-color-scheme: dark)');

  // `theme: auto` follows the viewer's OS scheme — unless they made an explicit
  // in-diagram choice, which is remembered for standalone viewing.
  const applyAuto = (): void => {
    if (readRoot(root, 'themeMode') === 'auto' && !readStored('theme')) {
      writeRoot(root, 'theme', mql.matches ? 'dark' : 'light');
    }
  };
  // a URL theme wins (applied before paint by the pre-boot script; again here
  // in case the runtime was loaded without it), then the viewer's choice
  const url = parseModularParams(location.search, location.hash);
  applyModularParams(root, url);
  if (url.theme === undefined) {
    const choice = readStored('theme');
    if (choice === 'dark' || choice === 'light') writeRoot(root, 'theme', choice);
    else applyAuto();
  }
  mql.addEventListener('change', applyAuto);

  // Embed API: a host page (docs site, blog, app) owns the surrounding UI, so
  // it can drive the diagram's theme. A diagram in an iframe is otherwise an
  // isolated document that can't see the host's light/dark toggle.
  //   host → iframe:  postMessage({ type: 'marrow:theme', theme: 'dark'|'light'|'auto' })
  //   iframe → host:  postMessage({ type: 'marrow:ready' })  (once, on load)
  // A host-driven theme is not persisted — it must not leak into standalone use.
  addEventListener('message', (e: MessageEvent) => {
    const d: unknown = e.data;
    if (!isEmbedMessage(d) || d.type !== EMBED.theme) return;
    if (d.theme === 'auto') {
      writeRoot(root, 'themeMode', 'auto');
      applyAuto();
    } else {
      writeRoot(root, 'themeMode', undefined);
      writeRoot(root, 'theme', d.theme);
    }
  });
  if (window.parent !== window) {
    try {
      window.parent.postMessage({ type: EMBED.ready }, '*');
    } catch {
      /* cross-origin parent — the host can still post in, we just can't ping out */
    }
  }

  // the static chrome ships "Ctrl K"; swap for the platform's own key on Macs
  if (/Mac|iP(hone|ad|od)/.test(navigator.platform)) {
    for (const btn of findAll(document, 'search.open')) {
      const kbd = btn.querySelector('kbd');
      if (kbd) kbd.textContent = '⌘ K';
    }
  }

  for (const btn of findAll(document, 'theme.toggle')) {
    btn.addEventListener('click', (ev) => {
      const opt = closestHook(ev.target, 'theme.option');
      const val = opt ? param(opt, 'themeVal') : undefined;
      const next = val === 'dark' || val === 'light' ? val : readRoot(root, 'theme') === 'light' ? 'dark' : 'light';
      writeRoot(root, 'theme', next);
      writeRoot(root, 'themeMode', undefined);
      writeStored('theme', next);
    });
  }
}

// ─── sidebar ────────────────────────────────────────────────────────────────

function setupSidebar(ctx: Ctx | undefined): Surface {
  const sidebar = find(document, 'sidebar.panel');
  const toggles = findAll(document, 'sidebar.toggle');
  const root = rootEl();

  // the phone tab bar's Pages opens this drawer (wired in setupMobileBar)
  const pagesTab = find(document, 'mobile.pages');
  // ≤1024 px the sidebar is a drawer over the page: it starts closed, and
  // the remembered state (a desktop preference) is neither read nor written
  const narrow = (): boolean => window.innerWidth <= 1024;
  // minimal chrome has no sidebar at all — it can never be open
  const minimal = (): boolean => readRoot(root, 'chrome') === 'minimal';
  const setOpen = (want: boolean): void => {
    const open = want && !minimal();
    sidebar.classList.toggle('open', open);
    sidebar.classList.toggle('is-collapsed', !open);
    for (const btn of toggles) btn.classList.toggle('on', open);
    pagesTab.setAttribute('aria-expanded', String(open));
    if (!narrow() && !minimal()) writeStored('sidebar', open ? 'open' : 'closed');
  };
  const defaultOpen = !sidebar.classList.contains('is-collapsed');
  const initial = (): boolean => {
    if (narrow() || minimal()) return false;
    const remembered = readStored('sidebar');
    return remembered !== null ? remembered === 'open' : defaultOpen;
  };
  setOpen(initial());
  // crossing the drawer breakpoint restores the state that width starts in
  matchMedia('(max-width: 1024px)').addEventListener?.('change', () => setOpen(initial()));
  addEventListener('hashchange', () => {
    if (minimal()) setOpen(false);
  });

  for (const btn of toggles) {
    btn.addEventListener('click', () => setOpen(!sidebar.classList.contains('open')));
  }
  // Site pages: the phone page picker in the drawer header switches pages
  const picker = maybe(sidebar, 'mobile.selector');
  if (picker) picker.addEventListener('change', () => go(picker.value));
  find(sidebar, 'sidebar.close').addEventListener('click', () => setOpen(false));
  document.addEventListener('pointerdown', (ev) => {
    if (narrow() && sidebar.classList.contains('open')) {
      const target = ev.target as Node;
      // the menubar popover is runtime-created (setupMenubar), not a page hook
      const menupop = document.querySelector<HTMLElement>('.m-menupop');
      if (menupop && !menupop.hidden && menupop.contains(target)) return;
      if (!sidebar.contains(target) && !pagesTab.contains(target) && !toggles.some((t) => t.contains(target))) {
        setOpen(false);
      }
    }
  });
  // collapsible nav groups (Branch, Building, …); in strip mode the head is
  // the group's single icon — clicking it expands the sidebar with it open
  sidebar.addEventListener('click', (ev) => {
    const head = closestHook(ev.target, 'sidebar.groupHead');
    if (!head) return;
    const group = head.parentElement!;
    if (!sidebar.classList.contains('open')) {
      setOpen(true);
      group.classList.remove('collapsed');
    } else {
      group.classList.toggle('collapsed');
    }
    head.setAttribute('aria-expanded', String(!group.classList.contains('collapsed')));
  });
  // shadcn SIDEBAR_KEYBOARD_SHORTCUT: ⌘B / Ctrl+B toggles the sidebar
  addEventListener('keydown', (ev) => {
    if (ev.key === 'b' && (ev.metaKey || ev.ctrlKey) && !isTyping()) {
      ev.preventDefault();
      setOpen(!sidebar.classList.contains('open'));
    }
  });

  // segmented controls (theme, labels)
  for (const seg of findAll(sidebar, 'settings.seg')) {
    const setting = param(seg, 'setting') as StorageName;
    const current = setting === 'theme' ? (readRoot(root, 'theme') ?? 'dark') : stored(setting, 'auto');
    syncSeg(seg, current);
    applySetting(ctx, setting, current);
    seg.addEventListener('click', (ev) => {
      const btn = (ev.target as Element).closest<HTMLButtonElement>(`button[${ATTR.value}]`);
      if (!btn) return;
      const value = param(btn, 'value')!;
      syncSeg(seg, value);
      writeStored(setting, value);
      applySetting(ctx, setting, value);
    });
  }
  return { isOpen: () => sidebar.classList.contains('open'), set: setOpen };
}

/**
 * The phone chrome (< 768 px; hidden, but wired, at every width): the tab
 * bar's Pages / Search / Fit / Menu and the top strip's title. The bar's
 * panels are exclusive — opening one closes the others — and each owner
 * keeps its tab's aria-expanded current. Pages also closes the inspector
 * sheet, which would otherwise cover the drawer.
 */
function setupMobileBar(ctx: Ctx | undefined, panels: { pages: Surface; search: Surface; menu: Surface }): void {
  const all = [panels.pages, panels.search, panels.menu];
  const bind = (id: 'mobile.pages' | 'mobile.search' | 'mobile.menu', own: Surface): void => {
    find(document, id).addEventListener('click', () => {
      const want = !own.isOpen();
      for (const p of all) if (p !== own && p.isOpen()) p.set(false);
      own.set(want);
      if (want && own === panels.pages && readRoot(rootEl(), 'chrome') !== 'minimal') {
        const insp = find(document, 'inspector.panel');
        insp.hidden = true;
        setSheetSnap(insp, 'closed');
      }
    });
  };
  bind('mobile.pages', panels.pages);
  bind('mobile.search', panels.search);
  bind('mobile.menu', panels.menu);
  find(document, 'mobile.title').addEventListener('click', () => openAboutDialog(ctx));
  if (ctx === undefined) return;
  find(document, 'mobile.fit').addEventListener('click', () => ctx.camera.fit(true));
}

/** Mark the segmented-control button for `value` active. */
function syncSeg(seg: HTMLElement, value: string): void {
  for (const b of seg.querySelectorAll('button')) b.classList.toggle('active', param(b, 'value') === value);

}

/** Persist + apply a view setting and keep any sidebar segmented control in step. */
function setViewSetting(ctx: Ctx | undefined, key: StorageName, value: string): void {
  writeStored(key, value);
  applySetting(ctx, key, value);
  for (const seg of findAll(document, 'settings.seg')) if (param(seg, 'setting') === key) syncSeg(seg, value);
}

function applySetting(ctx: Ctx | undefined, setting: StorageName, value: string): void {
  const root = rootEl();
  switch (setting) {
    case 'theme':
      writeRoot(root, 'theme', value === 'light' ? 'light' : 'dark');
      break;
    case 'labels':
      writeRoot(root, 'labels', value);
      ctx?.engine?.setLabelMode(value as 'auto' | 'on' | 'off');
      break;
    case 'ports':
      writeRoot(root, 'ports', value);
      ctx?.engine?.setPortMode(value as 'auto' | 'on' | 'off');
      break;
    case 'motion':
      writeRoot(root, 'motion', value);
      ctx?.engine?.setMotion(value !== 'off');
      break;
    case 'minimap': {
      const wrap = maybe(document, 'minimap.root');
      if (wrap && (ctx?.data.devices.length ?? 0) >= 2) wrap.hidden = value === 'off';
      break;
    }
  }
}

/**
 * Inventory row details: a left-edge Drawer with the full device dossier
 * (no diagram round-trip), plus a row context menu — "See on diagram",
 * details, copy actions. Row click (outside links) opens the drawer too.
 */
function setupInventoryDetails(data: EmbeddedData): void {
  const panel = find(document, 'inspector.panel');
  if (data.devices.length === 0) return;

  registerYamlTabs(data);
  exposePublicApi(undefined);

  const deviceById = new Map(data.devices.map((d) => [d.id, d]));
  const linksByDevice = new Map<string, DataLink[]>();
  for (const l of data.links) {
    for (const key of [l.from.device, l.to.device]) {
      (linksByDevice.get(key) ?? linksByDevice.set(key, []).get(key)!).push(l);
    }
  }
  const maps: DeviceMaps = { deviceById, linksByDevice, devicePages: devicePageIds(data) };
  bindInspectorTabs(panel);

  const show = (id: string): void => {
    const d = deviceById.get(id);
    if (d) fillInspector(maps, d, show); // neighbor links navigate inside the drawer
  };
  find(panel, 'inspector.close').addEventListener('click', () => {
    panel.hidden = true;
  });
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !panel.hidden) panel.hidden = true;
  });

  const rowOf = (target: EventTarget | null): HTMLElement | null => closestHook(target, 'inventory.row');

  // click a row (not its link) → drawer
  document.addEventListener('click', (ev) => {
    if ((ev.target as Element).closest('a')) return;
    const row = rowOf(ev.target);
    if (row) show(param(row, 'id')!);
  });

  // ── row context menu (shadcn ContextMenu) ──
  const menu = document.createElement('div');
  menu.className = 'm-ctxmenu';
  menu.hidden = true;
  document.body.append(menu);
  let menuFor: string | undefined;
  const closeMenu = (): void => {
    menu.hidden = true;
    menuFor = undefined;
  };
  document.addEventListener('contextmenu', (ev) => {
    const row = rowOf(ev.target);
    if (!row) return;
    ev.preventDefault();
    menuFor = param(row, 'id')!;
    const d = deviceById.get(menuFor);
    if (!d) return;
    const item = (act: string, label: string): string =>
      `<button class="m-ctx-item" data-act="${act}"><span class="m-ctx-check"></span><span class="m-ctx-label">${html(label)}</span></button>`;
    menu.innerHTML =
      `<div class="m-ctx-title">${html(d.name)}<small>${html([d.mgmtIp, d.tier].filter(Boolean).join(' · ') || d.id)}</small></div>` +
      '<div class="m-ctx-sep"></div>' +
      item('details', 'View details') +
      item('diagram', 'See on diagram') +
      '<div class="m-ctx-sep"></div>' +
      item('copy-id', 'Copy device ID') +
      (d.mgmtIp !== undefined ? item('copy-ip', 'Copy mgmt IP') : '');
    menu.hidden = false;
    menu.style.left = '0px';
    menu.style.top = '0px';
    menu.style.left = `${Math.min(ev.clientX, innerWidth - menu.offsetWidth - 8)}px`;
    menu.style.top = `${Math.min(ev.clientY, innerHeight - menu.offsetHeight - 8)}px`;
  });
  menu.addEventListener('click', (ev) => {
    const btn = (ev.target as Element).closest<HTMLButtonElement>('.m-ctx-item');
    const id = menuFor;
    if (!btn || id === undefined) return;
    closeMenu();
    switch (btn.dataset['act']) {
      case 'details': show(id); break;
      case 'diagram': {
        // the row's name link already points at the device's canonical diagram
        const link = findAll(document, 'inventory.row')
          .find((r) => param(r, 'id') === id)
          ?.querySelector<HTMLAnchorElement>('a');
        if (link) go(link.href);
        break;
      }
      case 'copy-id': void navigator.clipboard?.writeText(id); break;
      case 'copy-ip': void navigator.clipboard?.writeText(deviceById.get(id)?.mgmtIp ?? ''); break;
    }
  });
  addEventListener('pointerdown', (ev) => {
    const t = ev.target as Node;
    if (!menu.hidden && !menu.contains(t)) closeMenu();
    if (!panel.hidden && !panel.contains(t) && !rowOf(ev.target) && !menu.contains(t)) panel.hidden = true;
  }, true);
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !menu.hidden) closeMenu();
  });
}

/** Inventory page: tabs (by-zone / flat), group-aware filter, per-bucket sort. */
function setupInventory(): void {
  const tables = findAll(document, 'inventory.table') as HTMLTableElement[];
  if (tables.length === 0) return;

  // shadcn Tabs: switch the hierarchy and flat views
  const tabs = findAll(document, 'inventory.tab');
  const views = findAll(document, 'inventory.view');
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      for (const t of tabs) t.classList.toggle('active', t === tab);
      for (const v of views) v.hidden = param(v, 'view') !== param(tab, 'tab');
    });
  }

  const filter = find(document, 'inventory.filter');
  const rowsOf = (root: Element): HTMLTableRowElement[] => findAll(root, 'inventory.row') as HTMLTableRowElement[];
  const query = (): string => filter.value.trim().toLowerCase();
  const matchesQuery = (row: HTMLTableRowElement): boolean =>
    query() === '' || (param(row, 'search') ?? '').includes(query());

  // ── shadcn Pagination, once per table (each zone card AND the flat view) ──
  const PAGE_SIZE = 50;
  const pagerHtml = (pages: number, pageNo: number): string => {
    const num = (p: number): string => `<button type="button" class="m-page${p === pageNo ? ' active' : ''}" data-p="${p}">${p + 1}</button>`;
    const ell = '<span class="m-page-ell">…</span>';
    let nums = '';
    if (pages <= 7) {
      for (let p = 0; p < pages; p++) nums += num(p);
    } else {
      nums += num(0);
      if (pageNo > 2) nums += ell;
      for (let p = Math.max(1, pageNo - 1); p <= Math.min(pages - 2, pageNo + 1); p++) nums += num(p);
      if (pageNo < pages - 3) nums += ell;
      nums += num(pages - 1);
    }
    return (
      `<button type="button" class="m-page m-page-nav" data-p="${pageNo - 1}" ${pageNo === 0 ? 'disabled' : ''}>‹ Previous</button>` +
      nums +
      `<button type="button" class="m-page m-page-nav" data-p="${pageNo + 1}" ${pageNo === pages - 1 ? 'disabled' : ''}>Next ›</button>`
    );
  };
  interface Pager {
    refresh: () => void;
    reset: () => void;
  }
  const byTable = new Map<HTMLTableElement, Pager>();
  for (const table of tables) {
    const card = closestHook(table, 'inventory.group');
    const pagerEl = findAll(card ?? closestHook(table, 'inventory.view') ?? table, 'inventory.pager')[0];
    let pageNo = 0;
    const refresh = (): void => {
      const all = rowsOf(table);
      const matched = all.filter(matchesQuery);
      for (const row of all) row.hidden = true;
      const pages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
      pageNo = Math.min(pageNo, pages - 1);
      for (const row of matched.slice(pageNo * PAGE_SIZE, (pageNo + 1) * PAGE_SIZE)) row.hidden = false;
      for (const tb of table.tBodies) {
        // a nested-zone header hides when none of its rows are on this page
        const sub = findAll(tb, 'inventory.sub')[0];
        if (sub) sub.hidden = !rowsOf(tb).some((row) => !row.hidden);
      }
      if (card) card.hidden = matched.length === 0; // filter emptied the zone
      if (pagerEl) pagerEl.innerHTML = pages <= 1 ? '' : pagerHtml(pages, pageNo);
    };
    pagerEl?.addEventListener('click', (ev) => {
      const btn = (ev.target as Element).closest<HTMLButtonElement>('.m-page');
      if (!btn || btn.disabled) return;
      pageNo = Number(btn.dataset['p']);
      refresh();
    });
    byTable.set(table, { refresh, reset: () => { pageNo = 0; } });
    refresh();
  }
  filter.addEventListener('input', () => {
    for (const pager of byTable.values()) {
      pager.reset();
      pager.refresh();
    }
  });

  // column sort — within each tbody, so zone buckets keep their hierarchy;
  // every table re-paginates after sorting
  for (const table of tables) {
    const dirs = new Map<number, 1 | -1>();
    findAll(table, 'inventory.sort').forEach((th, col) => {
      th.addEventListener('click', () => {
        const dir = (dirs.get(col) ?? 1) as 1 | -1;
        dirs.set(col, dir === 1 ? -1 : 1);
        for (const tb of table.tBodies) {
          const rows = rowsOf(tb);
          rows.sort(
            (a, b) =>
              dir * (a.cells[col]?.textContent ?? '').localeCompare(b.cells[col]?.textContent ?? '', undefined, {
                numeric: true,
              }),
          );
          for (const row of rows) tb.append(row); // sub-header stays first
        }
        byTable.get(table)?.refresh();
      });
    });
  }

  // ── shadcn Resizable: handles BETWEEN zone panels — dragging trades height
  // between the section above and the section below, like a panel group ──
  const handles = findAll(document, 'inventory.resizeRow');
  const syncHandles = (): void => {
    for (const handle of handles) {
      const prev = handle.previousElementSibling as HTMLElement | null;
      const next = handle.nextElementSibling as HTMLElement | null;
      handle.hidden = !prev || !next || prev.hidden || next.hidden;
    }
  };
  syncHandles();
  filter.addEventListener('input', syncHandles);
  for (const handle of handles) {
    handle.addEventListener('pointerdown', (ev) => {
      const scrollIn = (el: Element | null): HTMLElement | undefined => (el ? findAll(el, 'inventory.scroll')[0] : undefined);
      const prev = scrollIn(handle.previousElementSibling);
      const next = scrollIn(handle.nextElementSibling);
      if (!prev || !next) return;
      ev.preventDefault();
      handle.setPointerCapture(ev.pointerId);
      const startY = ev.clientY;
      const prevH = prev.getBoundingClientRect().height;
      const nextH = next.getBoundingClientRect().height;
      const MIN = 96;
      const move = (e: PointerEvent): void => {
        const d = Math.max(-(prevH - MIN), Math.min(nextH - MIN, e.clientY - startY));
        prev.style.maxHeight = `${prevH + d}px`;
        next.style.maxHeight = `${nextH - d}px`;
      };
      const stop = (): void => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', stop);
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', stop);
    });
  }

  // vertical handles between columns: dragging trades WIDTH with the neighbor
  for (const handle of findAll(document, 'inventory.resizeCol')) {
    handle.addEventListener('pointerdown', (ev) => {
      const prev = handle.previousElementSibling as HTMLElement | null;
      const next = handle.nextElementSibling as HTMLElement | null;
      if (!prev || !next) return;
      ev.preventDefault();
      handle.setPointerCapture(ev.pointerId);
      const startX = ev.clientX;
      const prevW = prev.getBoundingClientRect().width;
      const nextW = next.getBoundingClientRect().width;
      const MIN_W = 250;
      const move = (e: PointerEvent): void => {
        const d = Math.max(-(prevW - MIN_W), Math.min(nextW - MIN_W, e.clientX - startX));
        prev.style.flex = `0 0 ${prevW + d}px`;
        next.style.flex = `0 0 ${nextW - d}px`;
      };
      const stop = (): void => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', stop);
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', stop);
    });
  }
}

function zoomCenter(ctx: Ctx, factor: number): void {
  const r = ctx.stage.getBoundingClientRect();
  ctx.camera.zoomAt(r.width / 2, r.height / 2, factor);
}

function setupKeyboard(ctx: Ctx): void {
  addEventListener('keydown', (ev) => {
    if (isTyping()) return;
    // Ctrl/⌘ zoom acts on the diagram, not the page
    if ((ev.metaKey || ev.ctrlKey) && (ev.key === '=' || ev.key === '+')) {
      ev.preventDefault();
      zoomCenter(ctx, 1.35);
      return;
    }
    if ((ev.metaKey || ev.ctrlKey) && ev.key === '-') {
      ev.preventDefault();
      zoomCenter(ctx, 1 / 1.35);
      return;
    }
    if ((ev.metaKey || ev.ctrlKey) && ev.key === '0') {
      ev.preventDefault();
      ctx.camera.fit(true);
      return;
    }
    if (ev.key === 'f') ctx.camera.fit(true);
    else if (ev.key === 'Escape') {
      const overlay = find(document, 'spotlight.root');
      if (!overlay.hidden) overlay.hidden = true;
      else deselect(ctx);
    } else if (ev.key === '+' || ev.key === '=') zoomCenter(ctx, 1.35);
    else if (ev.key === '-') zoomCenter(ctx, 1 / 1.35);
    else if (ev.key.startsWith('Arrow') && ctx.selected !== undefined) {
      const next = neighborInDirection(ctx, ctx.selected, ev.key);
      if (next !== undefined) {
        ev.preventDefault();
        selectDevice(ctx, next);
      }
    } else if ((ev.key === 'Enter' || ev.key === ' ') && ctx.mode === 'svg') {
      // keyboard focus on a node (tab order) opens it
      const el = document.activeElement;
      if (el instanceof SVGElement) {
        const nodeEl = el.closest<SVGGElement>(STAGE_HOOKS.nodeBound);
        if (nodeEl) {
          ev.preventDefault();
          const href = nodeEl.getAttribute(STAGE_ATTR.href);
          if (href !== null) go(rootPrefix() + href);
          else selectDevice(ctx, nodeEl.getAttribute(STAGE_ATTR.node)!, false);
        }
      }
    }
  });
}

/** Arrow-key traversal: the connected neighbor best matching the direction. */
function neighborInDirection(ctx: Ctx, from: string, key: string): string | undefined {
  const dir =
    key === 'ArrowUp' ? { x: 0, y: -1 } : key === 'ArrowDown' ? { x: 0, y: 1 } : key === 'ArrowLeft' ? { x: -1, y: 0 } : { x: 1, y: 0 };
  const origin = nodeWorldBox(ctx, from);
  if (!origin) return undefined;
  const ox = origin.x + origin.w / 2;
  const oy = origin.y + origin.h / 2;
  let best: string | undefined;
  let bestScore = 0.25; // require a meaningful directional component
  for (const nb of ctx.neighborIds.get(from) ?? []) {
    const box = nodeWorldBox(ctx, nb);
    if (!box) continue;
    const dx = box.x + box.w / 2 - ox;
    const dy = box.y + box.h / 2 - oy;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) continue;
    const score = (dx / dist) * dir.x + (dy / dist) * dir.y;
    if (score > bestScore) {
      bestScore = score;
      best = nb;
    }
  }
  return best;
}

// ─── minimap ────────────────────────────────────────────────────────────────

interface MiniGeometry {
  sceneW: number;
  sceneH: number;
  zones: Array<{ box: { x: number; y: number; w: number; h: number }; accent?: string }>;
  nodes: Array<{ box: { x: number; y: number; w: number; h: number }; status: string }>;
}

function miniGeometry(ctx: Ctx): MiniGeometry {
  if (ctx.mode === 'canvas') {
    const scene = ctx.engine!.scene;
    return {
      sceneW: scene.size.w,
      sceneH: scene.size.h,
      zones: scene.zones.map((z) => (z.accent !== undefined ? { box: z.box, accent: z.accent } : { box: z.box })),
      nodes: scene.nodes.map((n) => ({ box: n.box, status: n.status })),
    };
  }
  const svg = ctx.svg!;
  const zones: MiniGeometry['zones'] = [];
  for (const zoneEl of svg.querySelectorAll<SVGGElement>(STAGE_HOOKS.zone)) {
    const panel = zoneEl.querySelector<SVGRectElement>(STAGE_HOOKS.zonePanel);
    if (!panel) continue;
    const accent = /--m-zone-accent:\s*([^;"]+)/.exec(zoneEl.getAttribute('style') ?? '')?.[1];
    const box = {
      x: Number(panel.getAttribute('x')),
      y: Number(panel.getAttribute('y')),
      w: Number(panel.getAttribute('width')),
      h: Number(panel.getAttribute('height')),
    };
    zones.push(accent !== undefined ? { box, accent } : { box });
  }
  const nodes: MiniGeometry['nodes'] = [];
  for (const [, el] of ctx.nodeEls) {
    const b = (el as SVGGraphicsElement).getBBox();
    const status = [...el.classList].find((c) => c.startsWith('m-status-'))?.slice('m-status-'.length) ?? '';
    nodes.push({ box: { x: b.x, y: b.y, w: b.width, h: b.height }, status });
  }
  const size = sceneSizeOf(svg);
  return { sceneW: size.w, sceneH: size.h, zones, nodes };
}

function setupMinimap(ctx: Ctx): () => void {
  const wrap = find(document, 'minimap.root');
  if (ctx.data.devices.length < 2) return () => {};
  wrap.hidden = false;
  const geo = miniGeometry(ctx);
  const CW = 184;
  const CHMAX = 130;
  const PAD = 7;
  const k = Math.min((CW - PAD * 2) / geo.sceneW, (CHMAX - PAD * 2) / geo.sceneH);
  if (!(k > 0)) return () => {};
  const W = Math.round(geo.sceneW * k + PAD * 2);
  const H = Math.round(geo.sceneH * k + PAD * 2);

  let content = `<rect class="m-mini-world" x="${PAD}" y="${PAD}" width="${(geo.sceneW * k).toFixed(1)}" height="${(geo.sceneH * k).toFixed(1)}" rx="5"/>`;
  for (const z of geo.zones) {
    content += `<rect class="m-mini-zone" x="${(PAD + z.box.x * k).toFixed(1)}" y="${(PAD + z.box.y * k).toFixed(1)}" width="${(z.box.w * k).toFixed(1)}" height="${(z.box.h * k).toFixed(1)}" rx="3"${z.accent !== undefined ? ` style="--m-zone-accent:${z.accent}"` : ''}/>`;
  }
  const r = Math.max(1.4, Math.min(2.6, 3.4 - geo.nodes.length / 90));
  for (const n of geo.nodes) {
    content += `<circle class="m-mini-dot m-status-${n.status}" cx="${(PAD + (n.box.x + n.box.w / 2) * k).toFixed(1)}" cy="${(PAD + (n.box.y + n.box.h / 2) * k).toFixed(1)}" r="${r}"/>`;
  }

  const GLYPH_MAP =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/></svg>';
  const GLYPH_CHEVRON =
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  const initiallyCollapsed = readStored('minimap-collapsed') === '1';

  wrap.innerHTML =
    `<button class="m-mini-toggle" type="button" aria-label="${initiallyCollapsed ? 'Show minimap' : 'Hide minimap'}">${initiallyCollapsed ? GLYPH_MAP : GLYPH_CHEVRON}</button>` +
    `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${content}<rect class="m-mini-view" x="0" y="0" width="10" height="10" rx="2"/></svg>`;

  if (initiallyCollapsed) {
    wrap.classList.add('collapsed');
  }

  // by position, not `querySelector('svg')`: the toggle's glyph is an <svg>
  // too, comes first, and is replaced whenever the toggle flips
  const mini = wrap.lastElementChild as SVGSVGElement;
  const view = mini.lastElementChild as SVGRectElement;
  const frame: MiniFrame = { pad: PAD, scale: k, sceneW: geo.sceneW, sceneH: geo.sceneH };
  const world = worldInMap(frame);
  let drawn: DrawnView = { rect: world, covers: true };

  const sync = (): void => {
    const cam = ctx.camera.get();
    if (!(cam.k > 0)) return; // never write invalid geometry mid-animation
    drawn = drawnView(viewInMap(cam, ctx.camera.visibleArea(), frame), world);
    view.setAttribute('x', drawn.rect.x.toFixed(1));
    view.setAttribute('y', drawn.rect.y.toFixed(1));
    view.setAttribute('width', drawn.rect.w.toFixed(1));
    view.setAttribute('height', drawn.rect.h.toFixed(1));
    view.classList.toggle('m-mini-whole', drawn.covers);
  };

  /** client px → map units (the svg may be scaled by CSS) */
  const toMap = (ev: PointerEvent): { x: number; y: number } => {
    const box = mini.getBoundingClientRect();
    return {
      x: box.width > 0 ? ((ev.clientX - box.left) * W) / box.width : 0,
      y: box.height > 0 ? ((ev.clientY - box.top) * H) / box.height : 0,
    };
  };
  /** the world point at the centre of the visible area */
  const viewCentre = (): { x: number; y: number } => {
    const cam = ctx.camera.get();
    const vis = ctx.camera.visibleArea();
    return { x: (vis.x + vis.w / 2 - cam.x) / cam.k, y: (vis.y + vis.h / 2 - cam.y) / cam.k };
  };

  // one pointer at a time (mouse, pen or a single finger); the minimap sits
  // outside the stage, so the stage's pan handler never sees these events
  let active: { id: number; map: { x: number; y: number }; centre: { x: number; y: number } } | undefined;

  const onPointerDown = (ev: PointerEvent): void => {
    if (active || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    ev.preventDefault();
    ev.stopPropagation();
    const m = toMap(ev);
    // inside the drawn viewport: grab it. Elsewhere (or when the view shows
    // the whole world, so the outline is not a handle): jump there, then
    // keep dragging from the new position.
    if (drawn.covers || !containsPoint(drawn.rect, m.x, m.y)) {
      const target = mapToWorld(m.x, m.y, frame);
      ctx.camera.centerOn(target.x, target.y, false);
    }
    active = { id: ev.pointerId, map: m, centre: viewCentre() };
    wrap.classList.add('m-dragging');
    try {
      mini.setPointerCapture(ev.pointerId);
    } catch {}
  };

  const onPointerMove = (ev: PointerEvent): void => {
    if (!active || ev.pointerId !== active.id) return;
    ev.preventDefault();
    ev.stopPropagation();
    const m = toMap(ev);
    // the viewport follows the pointer 1:1 in map units; its centre stays
    // on the world (or no further off than where the drag began)
    const { centre } = active;
    const x = clampTo(centre.x + (m.x - active.map.x) / k, Math.min(0, centre.x), Math.max(geo.sceneW, centre.x));
    const y = clampTo(centre.y + (m.y - active.map.y) / k, Math.min(0, centre.y), Math.max(geo.sceneH, centre.y));
    ctx.camera.centerOn(x, y, false);
  };

  const onPointerUp = (ev: PointerEvent): void => {
    if (!active || ev.pointerId !== active.id) return;
    active = undefined;
    wrap.classList.remove('m-dragging');
    try {
      mini.releasePointerCapture(ev.pointerId);
    } catch {}
  };

  mini.addEventListener('pointerdown', onPointerDown);
  mini.addEventListener('pointermove', onPointerMove);
  mini.addEventListener('pointerup', onPointerUp);
  mini.addEventListener('pointercancel', onPointerUp);
  mini.addEventListener('lostpointercapture', onPointerUp);

  const toggle = wrap.firstElementChild as HTMLButtonElement;
  toggle.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  const applyCollapsed = (collapsed: boolean): void => {
    wrap.classList.toggle('collapsed', collapsed);
    toggle.innerHTML = collapsed ? GLYPH_MAP : GLYPH_CHEVRON;
    toggle.setAttribute('aria-label', collapsed ? 'Show minimap' : 'Hide minimap');
  };
  applyCollapsed(initiallyCollapsed);
  toggle.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const collapsed = !wrap.classList.contains('collapsed');
    applyCollapsed(collapsed);
    writeStored('minimap-collapsed', collapsed ? '1' : '0');
  });

  sync();
  return sync;
}


// ─── deep links ─────────────────────────────────────────────────────────────

function setupHash(ctx: Ctx): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(() => syncHash(ctx), 250);
  };
}

/** Write the view (`d`, `c`) into the hash; every other pair — `chrome`,
 *  `minimap`, `theme`, export flags — stays as the URL had it. */
function syncHash(ctx: Ctx): void {
  const state: ViewState = {};
  if (ctx.selected !== undefined) state.device = ctx.selected;
  const cam = ctx.camera.get();
  if (cameraInHash && cam.k > 0) {
    const vis = ctx.camera.visibleArea();
    state.camera = { x: (vis.x + vis.w / 2 - cam.x) / cam.k, y: (vis.y + vis.h / 2 - cam.y) / cam.k, k: cam.k };
  }
  replaceHash(editHash(location.hash, VIEW_KEYS, viewPairs(state)));
}

function replaceHash(next: string): void {
  if (next === location.hash || (next === '' && location.hash === '#')) return;
  try {
    history.replaceState(history.state, '', next || location.pathname + location.search);
  } catch {
    /* about:srcdoc (an inline-HTML embed) and sandboxed frames refuse URL writes */
  }
}

// ─── embed / kiosk flags across pages ───────────────────────────────────────

/** `url` with the URL options in effect (`chrome=minimal`, `minimap=off`, …)
 *  carried over when it is a page of this site; anything else unchanged. */
function withKiosk(url: string): string {
  const pairs = modularPairs(parseModularParams(location.search, location.hash));
  if (pairs.length === 0) return url;
  try {
    const site = new URL(rootPrefix() || './', location.href);
    const u = new URL(url, location.href);
    if (u.protocol !== site.protocol || u.host !== site.host || !u.pathname.startsWith(site.pathname)) return url;
    u.hash = withPairs(u.hash, pairs);
    return u.href;
  } catch {
    return url;
  }
}

/** Navigate to a page of this site, keeping embed / kiosk mode. */
function go(url: string): void {
  location.href = withKiosk(url);
}

/** Each link's href as the page shipped it, so a later pass starts from it. */
const shippedHref = new WeakMap<HTMLAnchorElement, string>();

/** Point every link to another page of this site at the same embed / kiosk
 *  mode: once at boot, on every `hashchange`, and — for links the runtime
 *  renders later — at the moment one is followed. */
function setupKioskLinks(): void {
  const rewrite = (a: HTMLAnchorElement): void => {
    const shipped = shippedHref.get(a) ?? a.getAttribute('href');
    if (shipped === null || shipped.startsWith('#') || a.hasAttribute('download')) return;
    shippedHref.set(a, shipped);
    const next = withKiosk(shipped);
    if (a.getAttribute('href') !== next) a.setAttribute('href', next);
  };
  const pass = (): void => {
    for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href]')) rewrite(a);
  };
  pass();
  addEventListener('hashchange', pass);
  for (const type of ['click', 'auxclick']) {
    document.addEventListener(
      type,
      (ev) => {
        const a = ev.target instanceof Element ? ev.target.closest<HTMLAnchorElement>('a[href]') : null;
        if (a) rewrite(a);
      },
      true,
    );
  }
}

// ─── print ──────────────────────────────────────────────────────────────────

/** Print the whole diagram on the page, whatever the camera shows: a viewBox
 *  over the scene while printing (the print stylesheet drops the camera
 *  transform), removed afterwards. */
function setupPrintFit(svg: SVGSVGElement, size: { w: number; h: number }): void {
  const fit = (on: boolean): void => {
    if (on) svg.setAttribute('viewBox', `0 0 ${size.w} ${size.h}`);
    else svg.removeAttribute('viewBox');
  };
  addEventListener('beforeprint', () => fit(true));
  addEventListener('afterprint', () => fit(false));
  matchMedia('print').addEventListener?.('change', (e) => fit(e.matches));
}

/** Top-left corner of the visible zoom controls + minimap, when they overlap the stage. */
function hudCorner(stageRect: DOMRect): { left: number; top: number } | undefined {
  let left = Infinity;
  let top = Infinity;
  for (const el of [maybe(document, 'camera.controls'), maybe(document, 'minimap.root')]) {
    if (!el || el.hidden) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || r.right <= stageRect.left || r.left >= stageRect.right || r.bottom <= stageRect.top || r.top >= stageRect.bottom) continue;
    left = Math.min(left, r.left);
    top = Math.min(top, r.top);
  }
  return left < Infinity ? { left, top } : undefined;
}

// ─── utils ──────────────────────────────────────────────────────────────────

/**
 * A miniature of the link exactly as the diagram draws it.
 *
 * It carries the real edge classes from @marrow/visual (`edgeClasses`), so
 * the swatch inherits width from speed, colour/dash from status and mode, and
 * the flowing-dash animation — and can never drift out of sync with the
 * diagram. Dashes are px, so a plain 56px line shows them as drawn.
 */
function linkSwatch(l: DataLink): string {
  return `<svg class="m-swatch" viewBox="0 0 56 10" aria-hidden="true"><path class="${edgeClasses(l)}" d="M1 5H55"/></svg>`;
}

function isTyping(): boolean {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
}

