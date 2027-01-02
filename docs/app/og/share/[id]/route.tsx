import { generateOGImage } from 'fumadocs-ui/og';
import { getShareMeta, isValidShareId } from '@/lib/community';

export const runtime = 'nodejs';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!isValidShareId(id)) {
    return new Response('Invalid share ID', { status: 400 });
  }

  const meta = await getShareMeta(id);
  const title = meta ? meta.title : 'Shared Network Topology';
  const stats = meta
    ? `${meta.nodes} nodes · ${meta.edges} links${meta.zones > 0 ? ` · ${meta.zones} zones` : ''}${meta.author ? ` · Shared by ${meta.author}` : ''}`
    : 'Interactive offline network topology compiled from YAML with Marrow.';

  return generateOGImage({
    title,
    description: meta?.description ? `${meta.description} (${stats})` : stats,
    site: 'Marrow Community Showcase',
  });
}
