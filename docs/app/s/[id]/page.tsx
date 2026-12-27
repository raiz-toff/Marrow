import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShareViewer } from '@/components/share-viewer';
import { getShareMeta, getShareYaml, isValidShareId } from '@/lib/community';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!isValidShareId(id)) return { title: 'Diagram Not Found — Marrow' };
  const meta = await getShareMeta(id);
  if (!meta) return { title: 'Diagram Not Found — Marrow' };
  return {
    title: `${meta.title} — Marrow`,
    description:
      meta.description ||
      `${meta.title} (${meta.nodes} nodes, ${meta.edges} links) — interactive offline network diagram compiled with Marrow.`,
  };
}

export default async function SharedDiagramPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidShareId(id)) notFound();

  const [meta, yaml] = await Promise.all([getShareMeta(id), getShareYaml(id)]);
  if (!meta) notFound();

  return <ShareViewer meta={meta} yaml={yaml} rawPath={`/s/${meta.id}/raw`} />;
}
