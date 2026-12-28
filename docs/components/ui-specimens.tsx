'use client';

import React, { useState } from 'react';
import {
  ArrowSquareOutIcon,
  DesktopIcon,
  DeviceMobileIcon,
  DeviceTabletIcon,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';

type ViewportSize = 'desktop' | 'tablet' | 'mobile';

const VIEWPORT_WIDTH: Record<ViewportSize, string> = {
  desktop: '100%',
  tablet: '820px',
  mobile: '390px',
};

export interface ShellBlockViewerProps {
  name: string;
  description: string;
  defaultViewport?: ViewportSize;
  height?: number;
}

export function ShellBlockViewer({
  name,
  description,
  defaultViewport = 'desktop',
  height = 600,
}: ShellBlockViewerProps) {
  const [viewport, setViewport] = useState<ViewportSize>(defaultViewport);

  return (
    <div className="not-prose my-8 flex flex-col gap-3">
      {/* shadcn-style block showcase toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-medium text-foreground">
            {description}
          </span>
          <span className="hidden sm:inline font-mono text-xs text-muted-foreground">
            {name}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="hidden md:inline-flex h-7 items-center gap-0.5 rounded-xl bg-muted p-[3px]">
            {(
              [
                ['desktop', 'Desktop', DesktopIcon],
                ['tablet', 'Tablet', DeviceTabletIcon],
                ['mobile', 'Mobile', DeviceMobileIcon],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-pressed={viewport === id}
                onClick={() => setViewport(id)}
                className={`inline-flex size-full px-1.5 items-center justify-center rounded-lg border transition-colors ${
                  viewport === id
                    ? 'border-transparent bg-background text-foreground shadow-2xs dark:border-input dark:bg-input/30'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="size-3.5" />
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="icon-sm"
            nativeButton={false}
            render={
              <a
                href={`/blocks/${name}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open ${name} in new tab`}
              />
            }
          >
            <ArrowSquareOutIcon />
          </Button>
        </div>
      </div>

      {/* Resizable iframe stage */}
      <div className="flex justify-center overflow-hidden rounded-2xl border border-border bg-muted/30">
        <iframe
          src={`/blocks/${name}`}
          title={`${name} — ${description}`}
          loading="lazy"
          style={{
            width: VIEWPORT_WIDTH[viewport],
            height: `${height}px`,
          }}
          className="border-0 bg-background transition-[width] duration-200 ease-out max-w-full"
        />
      </div>
    </div>
  );
}
