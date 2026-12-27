'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { ShareMeta } from '@/lib/community';
import { CommunityPublisher } from '@/components/community-publisher';

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function CommunityGalleryClient({
  initialItems,
  copyCmd,
}: {
  initialItems: ShareMeta[];
  copyCmd: ReactNode;
}) {
  const [items, setItems] = useState<ShareMeta[]>(initialItems);

  useEffect(() => {
    let active = true;
    fetch('/api/share', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; items?: ShareMeta[] } | null) => {
        if (active && data?.ok && Array.isArray(data.items)) {
          setItems(data.items);
        }
      })
      .catch(() => {
        // Keep build-time initialItems if offline
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="not-prose">
      <CommunityPublisher
        copyCmd={copyCmd}
        onPublished={(meta) => {
          if (!meta.listed) return;
          setItems((prev) => [meta, ...prev.filter((item) => item.id !== meta.id)]);
        }}
      />

      <div className="mt-8">
        {items.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-card)] px-6 py-12 text-center text-sm text-[var(--ds-muted-fg)]">
            No public diagrams listed yet. Click &ldquo;Share a topology&rdquo; above to publish the first one.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {items.map((item) => (
              <article
                key={item.id}
                className="group flex min-w-0 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-card)]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--ds-border)] bg-[var(--ds-bg)]">
                  <iframe
                    src={`/s/${item.id}/raw#chrome=minimal;controls=off;inspector=off`}
                    title={`${item.title} preview`}
                    loading="lazy"
                    sandbox="allow-scripts"
                    className="pointer-events-none h-full w-full border-0"
                  />
                  <Link
                    href={`/s/${item.id}`}
                    aria-label={`Open ${item.title}`}
                    className="absolute inset-0"
                  />
                </div>

                {/* Progressive disclosure: 3 attributes max (Title, Author/Date, Tabular Node·Zone metric) */}
                <Link
                  href={`/s/${item.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[var(--hover-layer)]"
                >
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-[var(--ds-fg)]">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-[var(--ds-muted-fg)]">
                      {item.author ? item.author : 'Community'}
                      {item.createdAt ? ` · ${formatShortDate(item.createdAt)}` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs tabular-nums text-[var(--ds-card-muted-fg)]">
                      {item.nodes} nodes{item.zones > 0 ? ` · ${item.zones} zones` : ''}
                    </span>
                    <ArrowUpRight
                      className="size-4 text-[var(--ds-muted-fg)] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                      strokeWidth={1.5}
                    />
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
