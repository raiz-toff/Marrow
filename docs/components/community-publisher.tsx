'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, FileUp, Plus, Upload, X } from 'lucide-react';
import { copyToClipboard } from '@/lib/copy';
import type { ShareMeta } from '@/lib/community';

const STARTER_YAML = `marrow: 2
name: Mini Homelab
description: Router, 2.5G switch, Proxmox host, and NAS
theme: dark

zones:
  - id: edge
    name: Edge & LAN
    accent: "#39c5cf"
  - id: lab
    name: Compute & Storage
    accent: "#f0883e"

devices:
  - id: router
    name: OPNsense Router
    icon: homelab/brands/opnsense
    tier: edge
    zone: edge
    status: up
  - id: core-sw
    name: 2.5G Core Switch
    icon: homelab/glyphs/switch
    tier: core
    zone: edge
    hero: true
    status: up
  - id: pve
    name: Proxmox Host
    icon: homelab/brands/proxmox
    tier: distribution
    zone: lab
    status: up
  - id: nas
    name: TrueNAS ZFS
    icon: homelab/brands/truenas
    tier: endpoint
    zone: lab
    status: up

links:
  - { from: router, to: core-sw, speed: 2.5G, mode: trunk, vlans: "10,20" }
  - { from: core-sw, to: pve, speed: 2.5G, mode: trunk, vlans: "10,20" }
  - { from: pve, to: nas, speed: 10G, kind: dac }
`;

interface DiagnosticItem {
  code: string;
  severity: string;
  message: string;
  loc?: { line: number; col: number };
  hint?: string;
}

interface PublishResult {
  id: string;
  url: string;
  rawUrl: string;
  listed: boolean;
}

export function CommunityPublisher({
  copyCmd,
  onPublished,
}: {
  copyCmd?: React.ReactNode;
  onPublished?: (meta: ShareMeta) => void;
}) {
  const [open, setOpen] = useState(false);
  const [yaml, setYaml] = useState('');
  const [author, setAuthor] = useState('');
  const [listed, setListed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<DiagnosticItem[]>([]);
  const [result, setResult] = useState<PublishResult | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setYaml(text);
    setError(null);
    setDiagnostics([]);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yaml.trim()) {
      setError('Paste or upload a Marrow topology YAML file first.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setDiagnostics([]);
    setResult(null);

    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ yaml, author, listed }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        id?: string;
        url?: string;
        rawUrl?: string;
        meta?: ShareMeta;
        report?: { diagnostics?: DiagnosticItem[] };
      };

      if (!res.ok || !data.ok || !data.id || !data.url) {
        setError(data.error || `Publish failed (HTTP ${res.status})`);
        if (Array.isArray(data.report?.diagnostics)) {
          setDiagnostics(data.report!.diagnostics.slice(0, 8));
        }
        return;
      }

      setResult({
        id: data.id,
        url: data.url,
        rawUrl: data.rawUrl || `${data.url}/raw`,
        listed,
      });
      if (data.meta) {
        onPublished?.(data.meta);
      }
    } catch (err) {
      setError(`Network error: ${(err as Error).message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!result) return;
    if (await copyToClipboard(result.url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="ds-focus inline-flex h-10 cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--ds-primary)] px-4 text-sm font-bold text-[var(--ds-primary-fg)] transition-opacity duration-150 hover:opacity-90"
        >
          <Plus className={`size-4 transition-transform duration-150 ${open ? 'rotate-45' : ''}`} strokeWidth={2} />
          <span>{open ? 'Close publisher' : 'Share a topology'}</span>
        </button>
        {copyCmd}
      </div>

      {open && (
        <section className="mt-6 rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-card)] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--ds-fg)]">
            Compile &amp; share a topology
          </h2>
          <p className="mt-1 text-sm text-[var(--ds-muted-fg)]">
            Paste declarative Marrow YAML (never raw HTML). Validated and compiled on the server into an instant link — zero site rebuild.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="ds-focus inline-flex size-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-[var(--ds-muted-fg)] hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)]"
          aria-label="Close publisher"
        >
          <X className="size-4" strokeWidth={1.5} />
        </button>
      </div>

      <form onSubmit={handlePublish} className="mt-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".yaml,.yml,text/yaml"
              onChange={(e) => void handleFile(e.target.files?.[0])}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="ds-focus inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--ds-border)] bg-[var(--ds-bg)] px-3 text-xs font-medium text-[var(--ds-fg)] hover:bg-[var(--hover-layer)]"
            >
              <FileUp className="size-3.5" strokeWidth={1.5} />
              <span>Load .yaml file</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setYaml(STARTER_YAML);
                setError(null);
                setDiagnostics([]);
              }}
              className="ds-focus inline-flex h-8 cursor-pointer items-center rounded-[var(--radius-sm)] px-2.5 text-xs font-medium text-[var(--ds-card-muted-fg)] hover:bg-[var(--hover-layer)] hover:text-[var(--ds-fg)]"
            >
              Insert starter homelab YAML
            </button>
          </div>

          <div
            role="group"
            aria-label="Visibility"
            className="inline-flex rounded-[var(--radius-sm)] border border-[var(--ds-border)] bg-[var(--ds-bg)] p-0.5 text-xs"
          >
            <button
              type="button"
              aria-pressed={listed}
              onClick={() => setListed(true)}
              className={`cursor-pointer rounded-[var(--radius-sm)] px-2.5 py-1 font-medium transition-colors ${
                listed
                  ? 'bg-[var(--ds-card)] text-[var(--ds-fg)] shadow-[inset_0_0_0_1px_var(--ds-border)]'
                  : 'text-[var(--ds-muted-fg)] hover:text-[var(--ds-fg)]'
              }`}
            >
              Public gallery
            </button>
            <button
              type="button"
              aria-pressed={!listed}
              onClick={() => setListed(false)}
              className={`cursor-pointer rounded-[var(--radius-sm)] px-2.5 py-1 font-medium transition-colors ${
                !listed
                  ? 'bg-[var(--ds-card)] text-[var(--ds-fg)] shadow-[inset_0_0_0_1px_var(--ds-border)]'
                  : 'text-[var(--ds-muted-fg)] hover:text-[var(--ds-fg)]'
              }`}
            >
              Unlisted link
            </button>
          </div>
        </div>

        <textarea
          value={yaml}
          onChange={(e) => setYaml(e.target.value)}
          placeholder="marrow: 2&#10;name: My Homelab&#10;devices: ..."
          rows={11}
          spellCheck={false}
          className="ds-focus w-full rounded-[var(--radius)] border border-[var(--ds-border)] bg-[var(--ds-bg)] p-3.5 font-mono text-xs leading-relaxed text-[var(--code-fg)] placeholder:text-[var(--ds-muted-fg)]"
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Optional author or Reddit/GitHub handle"
            maxLength={40}
            className="ds-focus h-9 w-full rounded-[var(--radius-sm)] border border-[var(--ds-border)] bg-[var(--ds-bg)] px-3 text-xs text-[var(--ds-fg)] placeholder:text-[var(--ds-muted-fg)] sm:max-w-xs"
          />

          <button
            type="submit"
            disabled={submitting}
            className="ds-focus inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-[var(--ds-primary)] px-4 text-xs font-bold text-[var(--ds-primary-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="size-3.5" strokeWidth={2} />
            <span>{submitting ? 'Validating & compiling...' : 'Compile & get link'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-4 rounded-[var(--radius)] border border-[var(--ds-border)] bg-[var(--ds-bg)] p-3.5 text-xs">
          <p className="font-semibold text-[var(--code-error)]">{error}</p>
          {diagnostics.length > 0 && (
            <ul className="mt-2 space-y-1.5 font-mono text-[var(--ds-fg)]">
              {diagnostics.map((d, idx) => (
                <li key={idx}>
                  <span className="text-[var(--code-error)]">{d.code}</span>
                  {d.loc ? ` (${d.loc.line}:${d.loc.col})` : ''}: {d.message}
                  {d.hint ? (
                    <span className="block text-[var(--ds-muted-fg)]">hint: {d.hint}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {result && (
        <div className="mt-4 flex flex-col gap-3 rounded-[var(--radius)] border border-[var(--ds-border)] bg-[var(--ds-bg)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--code-string)]">
              Live diagram published ({result.listed ? 'public gallery + direct link' : 'unlisted link'})
            </p>
            <p className="mt-0.5 truncate font-mono text-xs text-[var(--ds-fg)]">{result.url}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="ds-focus inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--ds-border)] bg-[var(--ds-card)] px-3 text-xs font-medium text-[var(--ds-fg)] hover:bg-[var(--hover-layer)]"
            >
              {copied ? (
                <>
                  <Check className="size-3.5 text-[var(--code-string)]" strokeWidth={1.75} />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" strokeWidth={1.5} />
                  <span>Copy URL</span>
                </>
              )}
            </button>
            <Link
              href={`/s/${result.id}`}
              className="ds-focus inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--ds-primary)] px-3 text-xs font-bold text-[var(--ds-primary-fg)] hover:opacity-90"
            >
              <span>Open</span>
              <ExternalLink className="size-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      )}
        </section>
      )}
    </div>
  );
}
