import { notFound } from 'next/navigation';
import {
  MarrowAppShell,
  type MarrowShellVariant,
} from '@/components/blocks/marrow-shell';

const VARIANTS: Record<string, MarrowShellVariant> = {
  'shell-workbench': 'workbench',
  'shell-inspector': 'inspector',
  'shell-collapsed': 'collapsed',
  'shell-minimal': 'minimal',
};

export function generateStaticParams() {
  return Object.keys(VARIANTS).map((id) => ({ id }));
}

export default async function ShellBlockPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const variant = VARIANTS[id];
  if (!variant) {
    notFound();
  }
  return <MarrowAppShell variant={variant} />;
}
