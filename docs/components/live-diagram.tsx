'use client';

import { useState } from 'react';
import { MarrowEmbed } from '@marrow/ui';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { copyToClipboard } from '../lib/copy';

export interface Example {
  id: string;
  label: string;
  /** File under docs/demos/, compiled into public/demo/. */
  file: string;
  yaml: string;
}

const CTRL =
  'ds-focus inline-flex h-9 shrink-0 items-center rounded-[var(--radius-sm)] px-3 text-sm font-medium transition-colors duration-150 cursor-pointer';

/**
 * The live diagram: a compiled Marrow page with the YAML it came from. With
 * `modes`, the reader also switches between minimal and full chrome.
 */
export function DemoExample({ examples, modes = false }: { examples: Example[]; modes?: boolean }) {
  const [active, setActive] = useState(examples[0]!);
  const [yamlOpen, setYamlOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [chrome, setChrome] = useState<'minimal' | 'full'>('minimal');
  const page = `/demo/${active.file.replace(/\.yaml$/, '.html')}`;
  const url = chrome === 'minimal' ? `${page}#chrome=minimal` : page;

  const copy = async () => {
    if (await copyToClipboard(active.yaml)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ds-border)] px-3 py-2">
        <div
          role="tablist"
          aria-label="Example topologies"
          className="flex w-full sm:w-auto min-w-0 sm:flex-1 items-center gap-1 overflow-x-auto"
        >
          {examples.map((ex) => {
            const selected = ex.id === active.id;
            return (
              <button
                key={ex.id}
                id={`example-tab-${ex.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActive(ex)}
                className={`${CTRL} ${
                  selected
                    ? 'bg-[var(--ds-bg)] font-semibold text-[var(--ds-fg)] shadow-[inset_0_0_0_1px_var(--ds-border)]'
                    : 'text-[var(--ds-card-muted-fg)] hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)]'
                }`}
              >
                {ex.label}
              </button>
            );
          })}
        </div>

        <div className="flex w-full sm:w-auto items-center justify-end gap-1 border-t border-[var(--ds-border)] pt-2 sm:border-t-0 sm:pt-0">
          {modes &&
            (['minimal', 'full'] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={chrome === c}
                onClick={() => setChrome(c)}
                className={`${CTRL} text-xs ${
                  chrome === c
                    ? 'bg-[var(--ds-bg)] font-semibold text-[var(--ds-fg)] shadow-[inset_0_0_0_1px_var(--ds-border)]'
                    : 'text-[var(--ds-card-muted-fg)] hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)]'
                }`}
              >
                {c}
              </button>
            ))}
          <button
            type="button"
            aria-expanded={yamlOpen}
            onClick={() => setYamlOpen((v) => !v)}
            className={`${CTRL} flex-1 sm:flex-none justify-center gap-1.5 text-xs ${
              yamlOpen
                ? 'bg-[var(--ds-bg)] font-semibold text-[var(--ds-fg)] shadow-[inset_0_0_0_1px_var(--ds-border)]'
                : 'text-[var(--ds-card-muted-fg)] hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)]'
            }`}
          >
            <span>{yamlOpen ? 'Hide' : 'Show'}</span>
            <span className="font-mono">{active.file}</span>
          </button>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            title="Open the diagram on its own page"
            className={`${CTRL} w-9 justify-center px-0 text-[var(--ds-card-muted-fg)] hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)]`}
          >
            <ExternalLink className="size-4" strokeWidth={1.5} />
            <span className="sr-only">Open {active.label} on its own page</span>
          </a>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row">
        {yamlOpen && (
          <div className="flex w-full lg:w-[340px] shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-[var(--ds-border)] bg-[var(--code-bg)]">
            <div className="flex h-10 items-center justify-between border-b border-[var(--ds-border)] px-3.5 text-xs text-[var(--ds-card-muted-fg)]">
              <span className="tabular-nums">{active.yaml.trim().split('\n').length} lines</span>
              <button
                type="button"
                onClick={copy}
                className="ds-focus inline-flex h-7 items-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-xs font-medium text-[var(--ds-card-muted-fg)] transition-colors duration-150 hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)] cursor-pointer"
              >
                {copied ? <Check className="size-3.5 text-[var(--code-string)]" strokeWidth={1.75} /> : <Copy className="size-3.5" strokeWidth={1.5} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="h-[240px] lg:h-0 lg:flex-1 overflow-auto p-3.5 font-mono text-xs leading-relaxed text-[var(--code-fg)]">
              <code>{active.yaml}</code>
            </pre>
          </div>
        )}
        <figure className="relative m-0 h-[420px] sm:h-[520px] lg:h-[640px] w-full min-w-0 lg:flex-1 bg-[var(--ds-bg)]">
          <MarrowEmbed
            key={url}
            src={page}
            title={`${active.label} diagram compiled by Marrow`}
            chrome={chrome}
            height="100%"
            floatingActions={false}
            className="h-full min-h-0 rounded-none border-0"
          />
          <figcaption className="sr-only">
            Interactive {active.label} network topology diagram compiled from {active.file} ({active.yaml.trim().split('\n').length} lines of Marrow YAML).
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
