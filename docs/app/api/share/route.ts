import { existsSync } from 'node:fs';
import { dirname, join, parse } from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { hasErrors, toJsonReport } from '@marrow/diagnostics';
import { loadCatalog, type IconCatalog } from '@marrow/icons';
import { validateSource } from '@marrow/schema';
import { createSiteBuilder, GeometryDefectError, TopologyTooLargeError } from '@marrow/site';
import { generateShareId, listCommunityShares, publishShareToGitHub, type ShareMeta } from '@/lib/community';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_YAML_BYTES = 128 * 1024;
const MAX_SHARE_DEVICES = 250;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 12;

const ipBuckets = new Map<string, { count: number; resetAt: number }>();
let cachedCatalog: IconCatalog | null = null;

function resolveIconCatalog(): IconCatalog {
  if (cachedCatalog) return cachedCatalog;
  let dir = process.cwd();
  for (;;) {
    const candidate = join(dir, 'icon-packs');
    if (existsSync(candidate)) {
      cachedCatalog = loadCatalog(candidate);
      return cachedCatalog;
    }
    const up = dirname(dir);
    if (up === dir || up === parse(dir).root) break;
    dir = up;
  }
  throw new Error('Server icon-packs directory not found');
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (ipBuckets.size > 500) {
    for (const [k, v] of ipBuckets) {
      if (v.resetAt <= now) ipBuckets.delete(k);
    }
  }
  const hit = ipBuckets.get(ip);
  if (!hit || hit.resetAt <= now) {
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (hit.count >= RATE_MAX_REQUESTS) return false;
  hit.count += 1;
  return true;
}

function cleanAuthor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().replace(/^@+/, '').slice(0, 40);
  if (!trimmed) return undefined;
  return trimmed.replace(/[^\w .-]/g, '').trim() || undefined;
}

export async function GET() {
  const items = await listCommunityShares();
  return NextResponse.json({ ok: true, items });
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { ok: false, error: 'Too many diagrams shared recently. Please wait a few minutes and try again.' },
      { status: 429 },
    );
  }

  let body: { yaml?: unknown; author?: unknown; listed?: unknown };
  try {
    body = (await req.json()) as { yaml?: unknown; author?: unknown; listed?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (typeof body.yaml !== 'string' || !body.yaml.trim()) {
    return NextResponse.json({ ok: false, error: 'Topology YAML is required.' }, { status: 400 });
  }

  const yamlSource = body.yaml;
  if (Buffer.byteLength(yamlSource, 'utf8') > MAX_YAML_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'Topology YAML exceeds the 128 KB public share limit.' },
      { status: 413 },
    );
  }

  let icons: IconCatalog;
  try {
    icons = resolveIconCatalog();
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: `Icon catalog unavailable: ${(err as Error).message}` },
      { status: 500 },
    );
  }

  const validated = validateSource(yamlSource, { icons });
  if (!validated.topology || hasErrors(validated.diagnostics)) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Topology validation failed.',
        report: toJsonReport(validated.diagnostics, 'topology.yaml'),
      },
      { status: 422 },
    );
  }

  if (validated.topology.devices.length > MAX_SHARE_DEVICES) {
    return NextResponse.json(
      {
        ok: false,
        error: `Shared single-page diagrams support up to ${MAX_SHARE_DEVICES} devices (got ${validated.topology.devices.length}).`,
      },
      { status: 422 },
    );
  }

  let html: string;
  let renderedNodes = validated.topology.devices.length;
  let renderedEdges = validated.topology.links.length;

  try {
    const builder = createSiteBuilder(validated.topology, {
      icons,
      shape: 'single',
      brand: {
        note: 'Shared via Marrow Community — compiled offline from declarative YAML',
        link: 'https://marrowdiagram.vercel.app',
        github: 'https://github.com/raiz-toff/Marrow',
      },
      themeConfig: {
        dark: { up: '#10b981' },
        links: { widthDefault: 2.2, widthTrunk: 3.2, width10g: 3.6 },
      },
    });
    const built = await builder.buildPage('index.html');
    if (!built) {
      return NextResponse.json({ ok: false, error: 'Compiler produced no output page.' }, { status: 500 });
    }
    html = built.content;
    renderedNodes = built.scene?.nodes.length ?? renderedNodes;
    renderedEdges = built.scene?.edges.length ?? renderedEdges;
  } catch (err) {
    if (err instanceof GeometryDefectError || err instanceof TopologyTooLargeError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 422 });
    }
    return NextResponse.json(
      { ok: false, error: `Compile failed: ${(err as Error).message}` },
      { status: 500 },
    );
  }

  const id = generateShareId();
  const title = (validated.topology.name || 'Untitled Topology').trim().slice(0, 100);
  const description = validated.topology.description?.trim().slice(0, 220) || undefined;
  const author = cleanAuthor(body.author) || cleanAuthor(validated.topology.author);
  const listed = Boolean(body.listed);

  const meta: ShareMeta = {
    id,
    title,
    ...(description ? { description } : {}),
    ...(author ? { author } : {}),
    listed,
    nodes: renderedNodes,
    edges: renderedEdges,
    zones: validated.topology.zones.length,
    bytes: Buffer.byteLength(html, 'utf8'),
    createdAt: new Date().toISOString(),
  };

  try {
    await publishShareToGitHub({ meta, yaml: yamlSource, html });
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'SHARE_TOKEN_MISSING') {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Sharing backend token (MARROW_SHARE_GITHUB_TOKEN) is not configured on this server yet.',
        },
        { status: 503 },
      );
    }
    return NextResponse.json({ ok: false, error: `Failed saving shared diagram: ${msg}` }, { status: 502 });
  }

  const origin = new URL(req.url).origin;
  return NextResponse.json({
    ok: true,
    id,
    url: `${origin}/s/${id}`,
    rawUrl: `${origin}/s/${id}/raw`,
    meta,
  });
}
