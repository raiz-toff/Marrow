import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShareViewer } from '@/components/share-viewer';
import { getShareMeta, getShareYaml, isValidShareId } from '@/lib/community';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!isValidShareId(id)) {
    return buildPageMetadata({
      title: 'Diagram Not Found',
      pathname: `/s/${id}`,
      noIndex: true,
    });
  }
  const meta = await getShareMeta(id);
  if (!meta) {
    return buildPageMetadata({
      title: 'Diagram Not Found',
      pathname: `/s/${id}`,
      noIndex: true,
    });
  }

  const description =
    meta.description ||
    `${meta.title} (${meta.nodes} nodes, ${meta.edges} links) interactive offline network topology compiled from YAML with Marrow.`;

  return buildPageMetadata({
    title: meta.title,
    description,
    pathname: `/s/${meta.id}`,
    imagePath: `/og/share/${meta.id}`,
    type: 'article',
    noIndex: !meta.listed,
  });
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
