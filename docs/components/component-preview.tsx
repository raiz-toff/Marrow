'use client';

import React, { useState } from 'react';
import {
  CheckIcon,
  CodeIcon,
  CopyIcon,
  EyeIcon,
  TerminalWindowIcon,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { copyToClipboard } from '../lib/copy';

interface ComponentPreviewProps {
  title?: string;
  name: string;
  description?: string;
  children: React.ReactNode;
  code?: string;
  height?: string;
  align?: 'center' | 'start' | 'stretch';
  installCommand?: string;
}

export function ComponentPreview({
  name,
  children,
  code,
  height = '420px',
  installCommand,
}: ComponentPreviewProps) {
  const [tab, setTab] = useState<'preview' | 'code' | 'cli'>('preview');
  const [copiedTarget, setCopiedTarget] = useState<'cli' | 'code' | null>(null);

  const canonicalName = name.startsWith('device-link')
    ? 'device-link'
    : name.startsWith('cable-badge')
      ? 'cable-badge'
      : name.startsWith('topology-canvas')
        ? 'topology-canvas'
        : name;

  const defaultInstall =
    installCommand ??
    `npx shadcn@latest add https://marrowdiagram.vercel.app/r/${canonicalName}.json`;

  const handleCopy = async (text: string, target: 'cli' | 'code') => {
    const success = await copyToClipboard(text);
    if (success) {
      setCopiedTarget(target);
      setTimeout(
        () => setCopiedTarget((curr) => (curr === target ? null : curr)),
        2000,
      );
    }
  };

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as 'preview' | 'code' | 'cli')}
      className="not-prose my-6 flex flex-col gap-2.5"
    >
      {/* Top action & base-rhea tab bar */}
      <div className="flex items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="preview" className="px-3 text-xs">
            <EyeIcon className="size-3.5" />
            <span>Preview</span>
          </TabsTrigger>
          {code && (
            <TabsTrigger value="code" className="px-3 text-xs">
              <CodeIcon className="size-3.5" />
              <span>Code</span>
            </TabsTrigger>
          )}
          <TabsTrigger value="cli" className="px-3 text-xs">
            <TerminalWindowIcon className="size-3.5" />
            <span>Install</span>
          </TabsTrigger>
        </TabsList>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (tab === 'code' && code) {
              void handleCopy(code, 'code');
            } else {
              void handleCopy(defaultInstall, 'cli');
            }
          }}
        >
          {copiedTarget === (tab === 'code' ? 'code' : 'cli') ? (
            <>
              <CheckIcon data-icon="inline-start" className="text-[#4cbc64]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <CopyIcon data-icon="inline-start" />
              <span>{tab === 'code' ? 'Copy Code' : 'Copy CLI'}</span>
            </>
          )}
        </Button>
      </div>

      {/* Preview */}
      <TabsContent value="preview">
        {canonicalName === 'topology-canvas' ? (
          <div className="w-full">{children}</div>
        ) : (
          <div
            style={{ minHeight: height }}
            className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-border bg-card/30 p-4 sm:p-6"
          >
            {children}
          </div>
        )}
      </TabsContent>

      {/* Code */}
      {code && (
        <TabsContent value="code">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-background font-mono text-xs">
            <div className="overflow-x-auto p-4">
              <pre className="whitespace-pre font-mono leading-relaxed text-foreground">
                {code}
              </pre>
            </div>
          </div>
        </TabsContent>
      )}

      {/* CLI Install */}
      <TabsContent value="cli">
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-2 font-mono text-xs text-foreground">
            <span className="truncate select-all">{defaultInstall}</span>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => void handleCopy(defaultInstall, 'cli')}
              aria-label="Copy install command"
            >
              {copiedTarget === 'cli' ? (
                <CheckIcon className="text-[#4cbc64]" />
              ) : (
                <CopyIcon />
              )}
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() =>
                void handleCopy(
                  `npx shadcn@latest add @marrow/${canonicalName}`,
                  'cli',
                )
              }
              className="rounded-lg bg-muted px-2 py-1 font-mono text-foreground transition-colors hover:bg-muted/80"
            >
              npx shadcn@latest add @marrow/{canonicalName}
            </button>
            <button
              type="button"
              onClick={() =>
                void handleCopy(`npx marrow add ${canonicalName}`, 'cli')
              }
              className="rounded-lg bg-muted px-2 py-1 font-mono text-foreground transition-colors hover:bg-muted/80"
            >
              npx marrow add {canonicalName}
            </button>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
