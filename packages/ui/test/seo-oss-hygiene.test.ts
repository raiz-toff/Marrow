import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  buildDocJsonLd,
  buildHomeJsonLd,
  buildPageMetadata,
  canonicalUrl,
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  PERSON_ID,
  SITE_LOCALE,
  SITE_URL,
  TWITTER_HANDLE,
} from '../../../docs/lib/seo';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (rel: string) => readFileSync(join(REPO_ROOT, rel), 'utf8');

describe('SEO, AEO & GitHub OSS Hygiene Contract (IndexOfRajkumar SOPs)', () => {
  it('enforces README.md <= 250 lines, zero shields.io badges, and canonical links', () => {
    const readme = readRepoFile('README.md');
    const lines = readme.split('\n');
    expect(lines.length).toBeLessThanOrEqual(250);
    expect(readme).toContain('<picture>');
    expect(readme).toContain('actions/workflows/ci.yml/badge.svg');
    expect(readme).not.toContain('img.shields.io');
    expect(readme).not.toContain('goreportcard.com');
    expect(readme).not.toContain('/docs/components');
    expect(readme).toContain('https://marrowdiagram.vercel.app/docs/ui');
    expect(readme).toContain('https://marrowdiagram.vercel.app/docs/showcase/community');
    expect(readme).not.toMatch(/mailto:|\.ts\.net\b/);
  });

  it('enforces lean governance files and 3-point PR template', () => {
    const contributing = readRepoFile('CONTRIBUTING.md');
    expect(contributing.split('\n').length).toBeLessThan(40);
    expect(contributing).not.toContain('CODE_OF_CONDUCT');

    const security = readRepoFile('SECURITY.md');
    expect(security).toContain('https://github.com/raiz-toff/Marrow/security/advisories/new');

    expect(existsSync(join(REPO_ROOT, 'CODE_OF_CONDUCT.md'))).toBe(false);
    expect(existsSync(join(REPO_ROOT, 'CITATION.cff'))).toBe(false);
    expect(existsSync(join(REPO_ROOT, 'docs/components/webmcp.tsx'))).toBe(false);

    const prTemplate = readRepoFile('.github/PULL_REQUEST_TEMPLATE.md');
    expect(prTemplate).toContain('**Before:**');
    expect(prTemplate).toContain('**Change:**');
    expect(prTemplate).toContain('**Future:**');

    const issueConfig = readRepoFile('.github/ISSUE_TEMPLATE/config.yml');
    expect(issueConfig).toContain('blank_issues_enabled: false');
    expect(issueConfig).toContain('/security/advisories/new');
  });

  it('enforces 40-char SHA-pinned GitHub Actions with read-only default permissions', () => {
    const wfDir = join(REPO_ROOT, '.github/workflows');
    const files = readdirSync(wfDir).filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'));
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = readFileSync(join(wfDir, file), 'utf8');
      expect(content).toMatch(/permissions:\s*\n\s*contents:\s*read/);

      const usesMatches = [...content.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)];
      expect(usesMatches.length).toBeGreaterThan(0);
      for (const match of usesMatches) {
        const ref = match[1]!;
        expect(ref).toMatch(/^[^@]+@[0-9a-f]{40}$/);
      }
    }
  });

  it('enforces RFC 9116 /.well-known/security.txt without raw emails and >= 30 days until expiry', () => {
    const secTxt = readRepoFile('docs/public/.well-known/security.txt');
    expect(secTxt).toContain('Contact: https://github.com/raiz-toff/Marrow/security/advisories/new');
    expect(secTxt).toContain('Contact: https://www.rajkumarneupane.com/contact');
    expect(secTxt).toContain('Canonical: https://marrowdiagram.vercel.app/.well-known/security.txt');
    expect(secTxt).not.toContain('mailto:');
    expect(secTxt).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);

    const expiresMatch = secTxt.match(/^Expires:\s*(.+)$/m);
    expect(expiresMatch).not.toBeNull();
    const expiresMs = Date.parse(expiresMatch![1]!.trim());
    expect(Number.isNaN(expiresMs)).toBe(false);
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    expect(expiresMs - Date.now()).toBeGreaterThan(thirtyDaysMs);
  });

  it('enforces canonical metadata, 2-7 word title without colons/em-dashes, 70-160 char description, and 1200x630 PNG OG cards', () => {
    const words = DEFAULT_TITLE.trim().split(/\s+/);
    expect(words.length).toBeGreaterThanOrEqual(2);
    expect(words.length).toBeLessThanOrEqual(7);
    expect(DEFAULT_TITLE).not.toContain(':');
    expect(DEFAULT_TITLE).not.toContain('—');

    expect(DEFAULT_DESCRIPTION.length).toBeGreaterThanOrEqual(70);
    expect(DEFAULT_DESCRIPTION.length).toBeLessThanOrEqual(160);

    const meta = buildPageMetadata({
      title: 'Switch Unit',
      description:
        'Render 19-inch, 10-inch, desktop, and DIN-rail network switches as precision inline vector SVG components.',
      pathname: '/docs/ui/switch-unit/',
      imagePath: '/og/docs/ui/switch-unit/image.png',
    });

    expect(meta.alternates?.canonical).toBe(`${SITE_URL}/docs/ui/switch-unit`);
    expect(meta.openGraph).toMatchObject({
      locale: SITE_LOCALE,
      siteName: 'Marrow',
      title: 'Switch Unit',
      url: `${SITE_URL}/docs/ui/switch-unit`,
    });

    const images = meta.openGraph?.images as Array<{ url: string; width: number; height: number }>;
    expect(images[0]).toMatchObject({
      url: `${SITE_URL}/og/docs/ui/switch-unit/image.png`,
      width: 1200,
      height: 630,
    });
    expect(images[0]!.url).not.toMatch(/\.svg$/i);
    expect(meta.twitter).toMatchObject({
      card: 'summary_large_image',
      site: TWITTER_HANDLE,
      creator: TWITTER_HANDLE,
      title: 'Switch Unit',
    });
  });

  it('emits unified JSON-LD knowledge graph (#person, SoftwareApplication, SoftwareSourceCode, BreadcrumbList, TechArticle)', () => {
    const homeGraph = buildHomeJsonLd()['@graph'];
    const types = homeGraph.map((n) => n['@type']);
    expect(types).toEqual([
      'Person',
      'WebSite',
      'SoftwareApplication',
      'SoftwareSourceCode',
    ]);
    expect(homeGraph[0]).toMatchObject({
      '@id': PERSON_ID,
      name: 'Rajkumar Neupane',
    });
    expect(JSON.stringify(homeGraph)).not.toContain('mailto:');

    const docGraph = buildDocJsonLd({
      title: 'Switch Unit',
      pathname: '/docs/ui/switch-unit',
      slugs: ['ui', 'switch-unit'],
    })['@graph'];
    const breadcrumb = docGraph.find((n) => n['@type'] === 'BreadcrumbList') as {
      itemListElement: Array<{ item: string }>;
    };
    expect(breadcrumb.itemListElement.length).toBeGreaterThanOrEqual(3);
    expect(breadcrumb.itemListElement[0]!.item).toBe(canonicalUrl('/'));

    const article = docGraph.find((n) => n['@type'] === 'TechArticle') as {
      inLanguage: string;
      author: { '@id': string };
    };
    expect(article.inLanguage).toBe('en-CA');
    expect(article.author['@id']).toBe(PERSON_ID);
  });

  it('enforces en-CA locale, AI crawler split, Markdown negotiation, Content-Signal, and raw embed noindex headers', () => {
    const layout = readRepoFile('docs/app/layout.tsx');
    expect(layout).toContain('lang="en-CA"');
    expect(layout).not.toContain('WebMCP');

    const robotsSrc = readRepoFile('docs/app/robots.ts');
    for (const bot of ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'PerplexityBot']) {
      expect(robotsSrc).toContain(bot);
    }
    for (const scraper of ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended']) {
      expect(robotsSrc).toContain(scraper);
    }
    expect(robotsSrc).toContain('VERCEL_ENV');

    const nextCfg = readRepoFile('docs/next.config.mjs');
    expect(nextCfg).toContain('Strict-Transport-Security');
    expect(nextCfg).toContain('X-Content-Type-Options');
    expect(nextCfg).toContain("frame-ancestors 'self'; base-uri 'self'; object-src 'none'");
    expect(nextCfg).toContain('search=yes, ai-input=yes, ai-train=no');
    expect(nextCfg).toContain('text/markdown');
    expect(nextCfg).toContain("source: '/demo/:path*'");
    expect(nextCfg).toContain("source: '/blocks/:path*'");

    const rawShareRoute = readRepoFile('docs/app/s/[id]/raw/route.ts');
    expect(rawShareRoute).toContain("'X-Robots-Tag': 'noindex, nofollow'");

    const llmsRoute = readRepoFile('docs/app/llms.txt/route.ts');
    expect(llmsRoute).toContain("'Content-Type': 'text/markdown; charset=utf-8'");
  });

  it('enforces IndexOfRajkumar visual-and-diagrams & ui/principles SOPs on the landing page and 1200x630 OG cover', () => {
    const page = readRepoFile('docs/app/page.tsx');
    expect(page).toContain('CompilerCutawaySvg');
    expect(page).toContain('TierZoneElevationSvg');
    expect(page).toContain('HardwareSpecimenShowcase');
    expect(page).toContain('sr-only');
    expect(page).not.toContain('HeroScene');
    expect(page).not.toContain('OfficeScene');
    expect(page).not.toContain('rounded-[var(--radius-full)]');
    expect(page).not.toContain('—');

    const diagrams = readRepoFile('docs/components/landing-diagrams.tsx');
    // ISO 128 four-tier stroke separation (2.2px focal, 1.2px object, 0.9px dashed 5 4 zone, 0.75px datum)
    expect(diagrams).toContain('strokeWidth="2.2"');
    expect(diagrams).toContain('strokeWidth="1.2"');
    expect(diagrams).toContain('strokeWidth="0.9"');
    expect(diagrams).toContain('strokeDasharray="5 4"');
    expect(diagrams).toContain('strokeWidth="0.75"');
    // Zero echoed banned adjectives, zero private subnets (RFC 5737 only), zero fake telemetry
    expect(diagrams).not.toMatch(/\b(Scalable|Modern|Futuristic|Seamless)\b/i);
    expect(diagrams).not.toMatch(/10\.10\.|192\.168\.|\.ts\.net\b/);
    expect(diagrams).toContain('192.0.2.');
    expect(diagrams).not.toMatch(/°C|dBm\b/);

    const ogCover = readRepoFile('docs/app/opengraph-image.tsx');
    expect(ogCover).toContain('#0A0A0A');
    expect(ogCover).toContain('#58A9E9');
    expect(ogCover).toContain('width: 1200, height: 630');
    expect(ogCover).not.toContain('rn-mark');
  });
});
