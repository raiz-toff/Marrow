import { describe, expect, test } from 'vitest';
import {
  generateThemeCss,
  buildStylesheet,
  DEFAULT_DARK_PALETTE,
  DEFAULT_LIGHT_PALETTE,
  type ThemeConfig,
} from '../src/index.js';

describe('Design Token Contract & CSS Generation', () => {
  test('generates default theme CSS custom properties', () => {
    const css = generateThemeCss();
    expect(css).toContain(`--bg: ${DEFAULT_DARK_PALETTE.bg}`);
    expect(css).toContain(`--ink: ${DEFAULT_DARK_PALETTE.ink}`);
    expect(css).toContain(`--m-accent: ${DEFAULT_DARK_PALETTE.accent}`);
    expect(css).toContain(`--edge: ${DEFAULT_DARK_PALETTE.edge}`);
    expect(css).toContain('--edge-width-default: 1.5px');
    expect(css).toContain('--edge-width-10g: 3px');
    expect(css).toContain('--edge-width-trunk: 4.5px');

    // Light theme
    expect(css).toContain(':root[data-theme="light"]');
    expect(css).toContain(`--bg: ${DEFAULT_LIGHT_PALETTE.bg}`);
    expect(css).toContain(`--ink: ${DEFAULT_LIGHT_PALETTE.ink}`);
  });

  test('merges user theme overrides without losing default tokens', () => {
    const config: ThemeConfig = {
      dark: {
        bg: '#000000',
        accent: '#ff00ff',
        status: {
          up: '#00ff00',
        },
      },
      links: {
        widthDefault: 2.5,
        widthTrunk: 6,
      },
    };

    const css = generateThemeCss(config);
    expect(css).toContain('--bg: #000000');
    expect(css).toContain('--m-accent: #ff00ff');
    expect(css).toContain('--up: #00ff00');
    // Default tokens should remain for non-overridden properties
    expect(css).toContain(`--panel: ${DEFAULT_DARK_PALETTE.panel}`);
    expect(css).toContain('--edge-width-default: 2.5px');
    expect(css).toContain('--edge-width-trunk: 6px');
    expect(css).toContain('--edge-width-10g: 3px');
  });

  test('buildStylesheet combines theme variables with base styles', () => {
    const customCss = buildStylesheet({ dark: { bg: '#112233' } });
    expect(customCss).toContain('--bg: #112233');
    expect(customCss).toContain('.m-stage');
    expect(customCss).toContain('.m-edge');
    expect(customCss).toContain('.m-icon-btn');
  });
});

describe('stylesheet ⇄ visual language', () => {
  test('buildStylesheet splices visualCss() exactly once, with px dashes only', async () => {
    const { visualCss } = await import('@marrow/visual');
    const css = buildStylesheet();
    const vc = visualCss();
    expect(css.split(vc).length - 1).toBe(1);
    expect(css).not.toContain('pathLength');
  });

  test('link overrides accept px dash strings or lists', () => {
    const css = generateThemeCss({ links: { dashTunnel: '10 5', dashPeering: [2, 4], width10g: 4 } });
    expect(css).toContain('--dash-tunnel: 10 5;');
    expect(css).toContain('--dash-peering: 2 4;');
    expect(css).toContain('--edge-width-10g: 4px;');
  });

  test('status colours are honoured flat or nested', () => {
    expect(generateThemeCss({ dark: { up: '#00ff01' } })).toContain('--up: #00ff01;');
    expect(generateThemeCss({ dark: { status: { down: '#ff0001' } } })).toContain('--down: #ff0001;');
  });
});

/** The bodies of every `@media <query> { … }` block (balanced braces), joined. */
function media(css: string, query: string): string {
  const bodies: string[] = [];
  for (let start = css.indexOf(`@media ${query} {`); start >= 0; start = css.indexOf(`@media ${query} {`, start + 1)) {
    const open = css.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < css.length; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}' && --depth === 0) {
        bodies.push(css.slice(open + 1, i));
        break;
      }
    }
  }
  expect(bodies.length, `@media ${query}`).toBeGreaterThan(0);
  return bodies.join('\n');
}

/** Declarations of every top-level rule in `css` whose selector list names `selector`. */
function declsFor(css: string, selector: string): string {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, sel]) => sel!.split(',').some((s) => s.trim() === selector))
    .map(([, , body]) => body)
    .join(';');
}

describe('chrome modes in the stylesheet', () => {
  const css = buildStylesheet();

  test('minimal chrome has no sidebar backdrop and no mobile header bar', () => {
    for (const sel of ['.m-sidebar', '.m-sidebar-backdrop', '.m-mobile-bar']) {
      expect(declsFor(css, `html[data-chrome="minimal"] ${sel}`), sel).toContain('display: none !important');
    }
  });

  test('44 px touch targets follow a coarse pointer, not only phone widths', () => {
    const touch = media(css, '(max-width: 767px), (pointer: coarse)');
    for (const sel of ['.m-controls .m-btn', '.m-inspector-close', '.m-sidebar-close']) {
      expect(declsFor(touch, sel), sel).toContain('min-height: 44px');
    }
  });

  test('phones: 52px --bg-raise top header bar, 20px-radius inset stage card with 8px margins, no bottom tab bar or floating zoom stack', () => {
    const phone = media(css, '(max-width: 767px)');
    expect(declsFor(phone, ':root')).toContain('--mobile-nav-height: 52px');
    expect(declsFor(phone, '#marrow-chrome')).toContain('flex-direction: column');
    expect(declsFor(phone, '.m-mobile-bar')).toContain('background: var(--bg-raise)');
    const btn = declsFor(phone, '.m-mobile-btn');
    expect(btn).toContain('width: 36px');
    expect(btn).toContain('height: 36px');
    expect(btn).toContain('border-radius: var(--radius-sm)');
    const mainCol = declsFor(phone, '.m-main-column');
    expect(mainCol).toContain('border-radius: var(--radius-xl) !important');
    expect(mainCol).toContain('margin: 0 8px max(8px, env(safe-area-inset-bottom, 0px)) 8px !important');
    const drawer = declsFor(phone, '.m-sidebar');
    expect(drawer).toContain('right: 0');
    expect(drawer).toContain('border-left: 1px solid var(--line)');
    expect(drawer).toContain('border-radius: 0');
    expect(drawer).toContain('width: 85%');
    expect(drawer).toContain('max-width: 380px');
    expect(declsFor(phone, '.m-controls')).toContain('display: none !important');
    // the watermark keeps only its attribution line quietly inside the 20px stage card
    expect(declsFor(phone, '.m-watermark span')).toContain('display: none !important');
    expect(declsFor(phone, '.m-wm-attr')).toContain('10px');
    // outside the phone block the phone chrome is hidden
    const base = css.slice(css.indexOf('/* phone-only chrome'), css.indexOf('/* ── Tablet'));
    for (const sel of ['.m-mobile-bar', '.m-side-picker', '.m-wm-attr']) expect(declsFor(base, sel), sel).toContain('display: none');
  });

  test('the minimap sits in the stage frame, clear of the controls', () => {
    const decls = declsFor(css, '.m-minimap');
    expect(decls).toContain('position: absolute');
    expect(decls).toContain('var(--ctl-w)');
  });

  test('print: light palette, no chrome, one flowing document', () => {
    const custom = buildStylesheet({ light: { bg: '#eeeeee' } });
    const tokens = declsFor(media(custom, 'print'), ':root[data-theme]');
    expect(tokens).toContain('--bg: #eeeeee'); // the light palette, with overrides
    expect(tokens).toContain(`--ink: ${DEFAULT_LIGHT_PALETTE.ink}`);
    const print = media(css, 'print');
    for (const sel of ['.m-command-bar', '.m-mobile-bar', '.m-watermark', '.m-sidebar-backdrop', '.m-backdrop', '.m-controls']) {
      expect(declsFor(print, sel), sel).toContain('display: none !important');
    }
    expect(declsFor(print, 'html')).toMatch(/height: auto !important; overflow: visible !important/);
    expect(declsFor(print, '.m-camera')).toContain('transform: none !important');
  });

  test('spacious shell & DESIGN.md taste invariants: inset 20px stage, borderless gutter sidebar, zero banned effects', () => {
    expect(declsFor(css, '#marrow-chrome')).toContain('border: 0');
    const sidebar = declsFor(css, '.m-sidebar');
    expect(sidebar).toContain('border: 0');
    expect(sidebar).toContain('background: var(--sidebar)');
    const mainCol = declsFor(css, '.m-main-column');
    expect(mainCol).toContain('border-radius: var(--radius-xl)');
    expect(mainCol).toContain('height: calc(100% - 16px)');
    expect(mainCol).toContain('margin: 8px 8px 8px 0');
    const inspector = declsFor(css, '.m-inspector');
    expect(inspector).toContain('position: relative');
    expect(inspector).toContain('height: calc(100% - 16px)');
    expect(inspector).toContain('border-radius: var(--radius-xl)');
    expect(inspector).toContain('border: 1px solid var(--line)');
    const phoneInspector = declsFor(media(css, '(max-width: 767px)'), '.m-inspector');
    expect(phoneInspector).toContain('position: absolute');
    expect(phoneInspector).toContain('background: var(--panel)');
    expect(declsFor(css, '.m-backdrop')).toContain('display: none');
    expect(declsFor(css, '.m-about-watermark')).toContain('display: none !important');
    expect(declsFor(css, '.m-drawer-foot')).toContain('display: none !important');
    // Zero banned visual effects (drop-shadow, neon status glow, hover bounce)
    expect(css).not.toContain('drop-shadow(');
    expect(css).not.toContain('translateY(-1px)');
    expect(css).not.toContain('0 0 6px');
  });
});
