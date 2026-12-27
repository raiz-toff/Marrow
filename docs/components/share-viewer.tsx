'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Code2, Copy, ExternalLink, Link2 } from 'lucide-react';
import { copyToClipboard } from '@/lib/copy';
import type { ShareMeta } from '@/lib/community';

const BTN =
  'ds-focus inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer';

export function ShareViewer({
  meta,
  yaml,
  rawPath,
}: {
  meta: ShareMeta;
  yaml: string | null;
  rawPath: string;
}) {
  const [yamlOpen, setYamlOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedYaml, setCopiedYaml] = useState(false);

  const handleCopyLink = async () => {
    const href = typeof window !== 'undefined' ? window.location.href : `/s/${meta.id}`;
    if (await copyToClipboard(href)) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const handleCopyYaml = async () => {
    if (!yaml) return;
    if (await copyToClipboard(yaml)) {
      setCopiedYaml(true);
      setTimeout(() => setCopiedYaml(false), 1800);
    }
  };

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[var(--ds-bg)] text-[var(--ds-fg)]">
      <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[var(--ds-border)] bg-[var(--ds-card)] px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/docs/showcase/community"
            className={`${BTN} border border-[var(--ds-border)] bg-[var(--ds-bg)] text-[var(--ds-fg)] hover:bg-[var(--hover-layer)]`}
            title="Back to Community Showcase"
          >
            <ArrowLeft className="size-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Community</span>
          </Link>
          <span className="h-4 w-px bg-[var(--ds-border)]" aria-hidden="true" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-[var(--ds-fg)]">{meta.title}</h1>
              {meta.author && (
                <span className="hidden shrink-0 text-xs text-[var(--ds-muted-fg)] md:inline">
                  by {meta.author}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="mr-1 hidden font-mono text-xs tabular-nums text-[var(--ds-muted-fg)] lg:inline">
            {meta.nodes} nodes · {meta.edges} links
          </span>

          {yaml && (
            <button
              type="button"
              aria-expanded={yamlOpen}
              onClick={() => setYamlOpen((v) => !v)}
              className={`${BTN} ${
                yamlOpen
                  ? 'bg-[var(--ds-bg)] font-semibold text-[var(--ds-fg)] shadow-[inset_0_0_0_1px_var(--ds-border)]'
                  : 'text-[var(--ds-card-muted-fg)] hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)]'
              }`}
            >
              <Code2 className="size-3.5" strokeWidth={1.5} />
              <span>{yamlOpen ? 'Hide YAML' : 'YAML'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyLink}
            className={`${BTN} border border-[var(--ds-border)] bg-[var(--ds-bg)] text-[var(--ds-fg)] hover:bg-[var(--hover-layer)]`}
          >
            {copiedLink ? (
              <>
                <Check className="size-3.5 text-[var(--code-string)]" strokeWidth={1.75} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Link2 className="size-3.5" strokeWidth={1.5} />
                <span>Copy link</span>
              </>
            )}
          </button>

          <a
            href={rawPath}
            target="_blank"
            rel="noreferrer"
            title="Open standalone HTML in new tab"
            className={`${BTN} px-2 text-[var(--ds-card-muted-fg)] hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)]`}
          >
            <ExternalLink className="size-3.5" strokeWidth={1.5} />
            <span className="sr-only">Open standalone HTML</span>
          </a>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {yamlOpen && yaml && (
          <aside className="flex h-64 w-full shrink-0 flex-col border-b border-[var(--ds-border)] bg-[var(--code-bg)] lg:h-full lg:w-[380px] lg:border-r lg:border-b-0">
            <div className="flex h-9 shrink-0 items-center justify-between border-b border-[var(--ds-border)] px-3.5 text-xs text-[var(--ds-card-muted-fg)]">
              <span className="font-mono tabular-nums">
                topology.yaml · {yaml.trim().split('\n').length} lines
              </span>
              <button
                type="button"
                onClick={handleCopyYaml}
                className="ds-focus inline-flex h-7 cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] px-2 text-xs font-medium text-[var(--ds-card-muted-fg)] transition-colors hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)]"
              >
                {copiedYaml ? (
                  <>
                    <Check className="size-3.5 text-[var(--code-string)]" strokeWidth={1.75} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" strokeWidth={1.5} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="min-h-0 flex-1 overflow-auto p-3.5 font-mono text-xs leading-relaxed text-[var(--code-fg)]">
              <code>{yaml}</code>
            </pre>
          </aside>
        )}

        <main className="relative min-h-0 flex-1 bg-[var(--ds-bg)]">
          <iframe
            src={rawPath}
            title={`${meta.title} — Marrow diagram`}
            sandbox="allow-scripts allow-downloads"
            className="h-full w-full border-0"
          />
        </main>
      </div>
    </div>
  );
}
