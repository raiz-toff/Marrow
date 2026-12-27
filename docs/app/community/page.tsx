import type { Metadata } from 'next';
import Link from 'next/link';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { ArrowUpRight } from 'lucide-react';
import { baseOptions } from '@/lib/layout.shared';
import { listCommunityShares } from '@/lib/community';
import { CommunityPublisher } from '@/components/community-publisher';
import { CopyCommand } from '@/components/agent-setup-card';

export const revalidate = 30;

export const metadata: Metadata = {
  title: 'Community Topologies — Marrow',
  description:
    'Share and explore declarative homelab and network topologies compiled into interactive offline HTML diagrams with Marrow.',
};

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default async function CommunityPage() {
  const items = await listCommunityShares();

  return (
    <HomeLayout {...baseOptions()} className="landing">
      <div className="mx-auto w-full max-w-[1240px] border-x border-[var(--ds-border)]">
        <section className="px-4 pt-12 pb-10 sm:px-8 sm:pt-16">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-[var(--radius-full)] bg-[var(--ds-card)] px-3 py-1 shadow-[inset_0_0_0_1px_var(--ds-border)]">
              <span className="size-2 rounded-full bg-[var(--ds-accent)]" aria-hidden="true" />
              <span className="text-xs font-medium text-[var(--ds-card-muted-fg)]">
                Instant share links · Zero site rebuilds
              </span>
            </div>
            <h1 className="text-[length:var(--type-h1-size)] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--ds-fg)]">
              Community topologies
            </h1>
            <p className="mt-2.5 max-w-[65ch] text-base leading-relaxed text-[var(--ds-muted-fg)]">
              Explore live homelab and network diagrams shared by the community, inspect their YAML, or compile your own into an instant shareable link from the web or terminal.
            </p>
            <CommunityPublisher copyCmd={<CopyCommand command="marrow share net.yaml --public" />} />
          </div>
        </section>

        <div className="ds-hatch-band" aria-hidden="true" />

        <section className="px-4 py-10 sm:px-8 sm:py-12">
          {items.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--ds-muted-fg)]">
              No public diagrams listed yet. Click &ldquo;Share a topology&rdquo; above to publish the first one.
            </p>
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
        </section>
      </div>
    </HomeLayout>
  );
}
