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
          <div className="hidden md:inline-flex items-center rounded-lg border border-border bg-background p-0.5">
            {(
              [
                ['desktop', 'Desktop', DesktopIcon],
                ['tablet', 'Tablet', DeviceTabletIcon],
                ['mobile', 'Mobile', DeviceMobileIcon],
              ] as const
            ).map(([id, label, Icon]) => (
              <Button
                key={id}
                variant={viewport === id ? 'secondary' : 'ghost'}
                size="icon-xs"
                aria-label={label}
                aria-pressed={viewport === id}
                onClick={() => setViewport(id)}
              >
                <Icon />
              </Button>
            ))}
          </div>

          <Button
            variant="outline"
            size="icon-xs"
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
      <div className="overflow-hidden rounded-xl border border-border bg-muted/30 flex justify-center">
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
