// @vitest-environment happy-dom
/** A diagram page on a phone (360 px): Personal Design System Spacious Mobile
 *  Shell — 52 px --bg-raise top header bar (brand mark + title + Search / Fit /
 *  Menu / Sidebar ghost actions), zero bottom tab bar, 20 px-radius inset stage
 *  card framed by 8 px --bg-raise margins, pop-out 20 px sidebar drawer, and
 *  bottom-sheet inspector framing selected devices cleanly above the sheet. */
import { describe, expect, test, vi } from 'vitest';
import { buildStylesheet } from '@marrow/site';
import { hookSelector, STAGE_HOOKS, storageKey } from '../src/shared/page-contract.js';
import { boot, buildPagesOnce, click, frame, hook, installHarness, q, viewport } from './support/boot-harness.js';

const W = 360;
const H = 740;
const HEADER = 52;
const MARGIN = 8;
const STAGE_W = W - MARGIN * 2;
const STAGE_H = H - HEADER - MARGIN;

buildPagesOnce();
installHarness();

/** Phone layout as Chromium lays it out: 52px top header bar above the inset 20px-radius stage card. */
function phone(): void {
  hook('mobile.bar').getBoundingClientRect = () => new DOMRect(0, 0, W, HEADER);
  hook('mobile.menu').getBoundingClientRect = () => new DOMRect(W - 86, 8, 36, 36);
  hook('stage.root').getBoundingClientRect = () => new DOMRect(MARGIN, HEADER, STAGE_W, STAGE_H);
  const real = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) =>
    query.includes('reduced-motion')
      ? ({ matches: true, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as MediaQueryList)
      : real(query),
  );
  localStorage.setItem(storageKey('sidebar'), 'open'); // a desktop preference, ignored on a phone
}

function camera(): { x: number; y: number; k: number } {
  const m = /translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)\s*scale\(([-\d.e]+)/.exec(q(STAGE_HOOKS.camera).getAttribute('transform') ?? '');
  if (!m) throw new Error('test: no camera transform');
  return { x: Number(m[1]), y: Number(m[2]), k: Number(m[3]) };
}

const touch = (el: Element, type: string, x: number, y: number): void =>
  void el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 7, pointerType: 'touch' }));

describe('phone chrome (< 768 px)', () => {
  test('the stylesheet hides the floating zoom stack on phones only and keeps inspector tabs visible for Custom Fields', () => {
    const css = buildStylesheet();
    const phoneBlocks = css.split('@media (max-width: 767px) {').slice(1);
    expect(phoneBlocks.some((b) => b.includes('.m-controls { display: none !important; }'))).toBe(true);
    expect(phoneBlocks.some((b) => b.includes('.m-inspector-tabs {\n    display: none'))).toBe(false);
  });

  test('52px top mobile header bar, 100% stage-card fit, pop-out drawer, top-right menu popover, and title About modal', async () => {
    viewport(W, H);
    await boot('stage', phone);
    await frame();

    // 52px top header bar: title on the left, [Search, Fit, Menu, Sidebar] ghost buttons on the right
    const bar = hook('mobile.bar');
    expect([...bar.querySelectorAll('[data-m]')].map((b) => [b.localName, b.getAttribute('data-m')])).toEqual([
      ['button', 'mobile.title'],
      ['button', 'mobile.search'],
      ['button', 'mobile.fit'],
      ['button', 'mobile.menu'],
      ['button', 'mobile.pages'],
    ]);
    for (const id of ['search.open', 'sidebar.toggle', 'theme.toggle'] as const) expect(bar.querySelector(hookSelector(id))).toBeNull();

    // the header carries the diagram title
    expect(`${hook('mobile.title').textContent} — Marrow`).toBe(document.title);

    // fit centres the topology across 100% of the inset 20px-radius stage card (zero chrome overlap)
    const svg = q(`${hookSelector('stage.root')} svg`);
    const sceneW = Number(svg.getAttribute('data-w'));
    const sceneH = Number(svg.getAttribute('data-h'));
    const c = camera();
    expect(c.x + (sceneW * c.k) / 2).toBeCloseTo(STAGE_W / 2, 3);
    expect(c.y + (sceneH * c.k) / 2).toBeCloseTo(STAGE_H / 2, 3);

    // Sidebar toggle (mobile.pages): pop-out drawer starts closed at boot whatever desktop remembered
    const sidebar = hook('sidebar.panel');
    const pages = hook('mobile.pages');
    expect(sidebar.classList.contains('open')).toBe(false);
    click(pages);
    expect(sidebar.classList.contains('open')).toBe(true);
    expect(pages.getAttribute('aria-expanded')).toBe('true');
    // the Site's page picker sits in the drawer header, current page selected
    const picker = hook<HTMLSelectElement>('mobile.selector', sidebar);
    expect(picker.options.length).toBeGreaterThan(1);
    expect(picker.value).toBe(picker.selectedOptions[0]!.value);
    expect(picker.selectedOptions[0]!.value.endsWith(document.documentElement.dataset['page']!)).toBe(true);
    click(pages);
    expect(sidebar.classList.contains('open')).toBe(false);
    expect(pages.getAttribute('aria-expanded')).toBe('false');
    expect(localStorage.getItem(storageKey('sidebar'))).toBe('open');

    // Search: spotlight; header panels remain mutually exclusive
    const search = hook('mobile.search');
    const spotlight = hook('spotlight.root');
    click(search);
    expect(spotlight.hidden).toBe(false);
    expect(search.getAttribute('aria-expanded')).toBe('true');
    click(pages);
    expect(spotlight.hidden).toBe(true);
    expect(search.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar.classList.contains('open')).toBe(true);

    // Menu (⋯): View / Theme / Export / Help popover anchored below the top-right menu button
    const menu = hook('mobile.menu');
    click(menu);
    expect(sidebar.classList.contains('open')).toBe(false);
    const pop = q<HTMLElement>('.m-menupop');
    expect(pop.hidden).toBe(false);
    expect(menu.getAttribute('aria-expanded')).toBe('true');
    expect(Number.parseFloat(pop.style.top)).toBe(44 + 6);
    for (const label of ['Theme', 'Device labels', 'Port labels', 'Link motion', 'Export PNG', 'About this diagram']) {
      expect(pop.textContent).toContain(label);
    }
    // Theme toggle inside Menu popover switches theme cleanly
    const root = document.documentElement;
    const before = root.dataset['theme'];
    click(q('.m-ctx-item[data-act="t-theme"]', pop));
    expect(root.dataset['theme']).toBe(before === 'light' ? 'dark' : 'light');
    click(menu);
    expect(pop.hidden).toBe(true);
    expect(menu.getAttribute('aria-expanded')).toBe('false');

    // Fit
    const { Camera } = await import('../src/client/camera.js');
    const fit = vi.spyOn(Camera.prototype, 'fit');
    click(hook('mobile.fit'));
    expect(fit).toHaveBeenCalledWith(true);

    // Title opens About
    click(hook('mobile.title'));
    expect(hook('about.dialog').hidden).toBe(false);
    expect(hook('about.body').textContent).toMatch(/\d+ devices? · \d+ links?/);
    expect(hook('about.body').textContent).not.toContain('Devices:');
    click(hook('about.close'));

    // double-tap on empty stage zooms ×1.6 (a mouse double click does not)
    const stage = hook('stage.root');
    const k0 = camera().k;
    for (let i = 0; i < 2; i++) {
      touch(stage, 'pointerdown', 180, 400);
      touch(stage, 'pointerup', 180, 400);
    }
    await frame();
    expect(camera().k).toBeCloseTo(Math.min(k0 * 1.6, 4), 5);
  });

  test('in-card mobile Drawer stays inside the 20px curved stage card, frames diagram on top half, pulls up to full within card, and pulls down to close', async () => {
    viewport(W, H);
    await boot('stage', phone);
    await frame();

    const panel = hook('inspector.panel');
    const handle = hook('inspector.handle');
    const node = q(`${STAGE_HOOKS.node}:not([data-href])`);
    click(q('rect', node));
    await frame();

    // Opens at bottom 50% ('half') inside the curved card — no dimming scrim over the top-half diagram
    expect(panel.hidden).toBe(false);
    expect(panel.getAttribute('data-sheet-snap')).toBe('half');

    // Camera centers the selected node in the unobstructed top 50% of the curved stage card
    const nb = (node as unknown as SVGGraphicsElement).getBBox();
    const nodeCy = nb.y + nb.height / 2;
    const stageH = hook('stage.root').getBoundingClientRect().height;
    const camHalf = camera();
    expect(nodeCy * camHalf.k + camHalf.y).toBeCloseTo((stageH * 0.5) / 2, 1);

    // Pull UP on handle -> expands strictly within the curved card ('full' = calc(100% - 8px))
    const halfH = Math.round(stageH * 0.5);
    panel.getBoundingClientRect = () => new DOMRect(8, HEADER + halfH, W - 16, halfH);
    touch(handle, 'pointerdown', 180, HEADER + halfH + 10);
    touch(handle, 'pointermove', 180, HEADER + 40);
    expect(parseInt(panel.style.height, 10)).toBeLessThanOrEqual(stageH - 8);
    touch(handle, 'pointerup', 180, HEADER + 40);
    await frame();
    expect(panel.getAttribute('data-sheet-snap')).toBe('full');

    // Pull DOWN from full -> returns to bottom half ('half'); pull DOWN from half -> closes
    panel.getBoundingClientRect = () => new DOMRect(8, HEADER + 8, W - 16, stageH - 8);
    touch(handle, 'pointerdown', 180, HEADER + 18);
    touch(handle, 'pointermove', 180, HEADER + halfH);
    touch(handle, 'pointerup', 180, HEADER + halfH);
    await frame();
    expect(panel.getAttribute('data-sheet-snap')).toBe('half');

    panel.getBoundingClientRect = () => new DOMRect(8, HEADER + halfH, W - 16, halfH);
    touch(handle, 'pointerdown', 180, HEADER + halfH + 10);
    touch(handle, 'pointermove', 180, H - 20);
    touch(handle, 'pointerup', 180, H - 20);
    await frame();
    expect(panel.hidden).toBe(true);
  });
});
