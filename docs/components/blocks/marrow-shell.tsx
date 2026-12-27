'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowsOutSimpleIcon,
  CommandIcon,
  GraphIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  MoonIcon,
  PlusIcon,
  PolygonIcon,
  SidebarSimpleIcon,
  SquaresFourIcon,
  SunIcon,
  TableIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export type MarrowShellVariant =
  | 'workbench'
  | 'inspector'
  | 'collapsed'
  | 'minimal';

function InspectorBody() {
  return (
    <Tabs defaultValue="overview" className="flex-1 px-3 pt-2">
      <TabsList className="w-full">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="interfaces">Ports</TabsTrigger>
        <TabsTrigger value="neighbors">Peers</TabsTrigger>
        <TabsTrigger value="config">Config</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="pt-3">
        <div className="flex flex-col gap-2">
          <div className="h-9 rounded-lg bg-muted/60" />
          <div className="h-7 rounded-lg bg-muted/40" />
          <div className="h-7 rounded-lg bg-muted/40" />
        </div>
      </TabsContent>
      <TabsContent value="interfaces" className="pt-3">
        <div className="flex flex-col gap-2">
          <div className="h-7 rounded-lg bg-muted/50" />
          <div className="h-7 rounded-lg bg-muted/40" />
        </div>
      </TabsContent>
      <TabsContent value="neighbors" className="pt-3">
        <div className="flex flex-col gap-2">
          <div className="h-7 rounded-lg bg-muted/50" />
        </div>
      </TabsContent>
      <TabsContent value="config" className="pt-3">
        <div className="h-24 rounded-lg bg-muted/50 font-mono" />
      </TabsContent>
    </Tabs>
  );
}

export function MarrowAppShell({
  variant = 'workbench',
}: {
  variant?: MarrowShellVariant;
}) {
  const isMobile = useIsMobile();
  const [inspectorOpen, setInspectorOpen] = useState(variant === 'inspector');
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
  };

  return (
    <SidebarProvider
      defaultOpen={variant !== 'collapsed'}
      className="h-dvh overflow-hidden"
    >
      {/* Recessed borderless gutter Sidebar (variant="inset", Sheet on mobile) */}
      <Sidebar variant="inset">
        <SidebarHeader className="gap-2.5 p-3">
          <div className="flex items-baseline justify-between px-1">
            <span className="text-sm font-semibold text-sidebar-foreground">
              Lab Overview
            </span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              0 · 0
            </span>
          </div>

          <Tabs defaultValue="view" className="w-full">
            <TabsList className="w-full">
              <TabsTrigger value="view">View</TabsTrigger>
              <TabsTrigger value="export">Export</TabsTrigger>
              <TabsTrigger value="help">Help</TabsTrigger>
            </TabsList>
          </Tabs>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Browse</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive>
                    <GraphIcon />
                    <span>Overview</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <SquaresFourIcon />
                    <span>Zones</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge className="font-mono tabular-nums">
                    0
                  </SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <TableIcon />
                    <span>Inventory</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge className="font-mono tabular-nums">
                    0
                  </SidebarMenuBadge>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Networks</SidebarGroupLabel>
            <SidebarGroupContent>
              <div className="flex flex-col gap-1.5 px-2">
                <div className="h-7 rounded-lg bg-sidebar-accent/60" />
                <div className="h-7 rounded-lg bg-sidebar-accent/40" />
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="sm">
                <PolygonIcon />
                <span className="font-medium">Marrow</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      {/* Inset Workspace Stage Card (base-rhea rounded-2xl + border) */}
      <SidebarInset className="overflow-hidden border border-border">
        {/* Top Command Bar */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger />
            <Separator
              orientation="vertical"
              className="mr-1 data-vertical:h-4 data-vertical:self-auto"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden sm:inline-flex">
                  <BreadcrumbLink href="#">Marrow</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:inline-flex" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Overview</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex text-muted-foreground font-normal"
            >
              <MagnifyingGlassIcon data-icon="inline-start" />
              <span>Search…</span>
              <KbdGroup className="ml-2">
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </KbdGroup>
            </Button>

            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </Button>

            <Button
              variant={inspectorOpen ? 'secondary' : 'ghost'}
              size="icon-sm"
              onClick={() => setInspectorOpen((v) => !v)}
              aria-label="Toggle inspector"
              aria-pressed={inspectorOpen}
            >
              <SidebarSimpleIcon className="rotate-180" />
            </Button>
          </div>
        </header>

        {/* Stage + Docked Right Inspector */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <div
            className="relative flex-1 min-w-0"
            style={{
              backgroundImage:
                'radial-gradient(var(--border) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            {/* Bottom-left Minimap Card */}
            <div className="hidden sm:flex absolute bottom-3 left-3 h-20 w-32 items-end rounded-xl border border-border bg-card/85 p-2.5 text-xs text-muted-foreground backdrop-blur-xs">
              Minimap
            </div>

            {/* Bottom-right Camera Controls */}
            <div className="absolute right-3 bottom-3 flex flex-col gap-0.5 rounded-xl border border-border bg-card/90 p-1 shadow-xs backdrop-blur-xs">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button variant="ghost" size="icon-sm" aria-label="Zoom in" />
                  }
                >
                  <PlusIcon />
                </TooltipTrigger>
                <TooltipContent side="left">Zoom in</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button variant="ghost" size="icon-sm" aria-label="Zoom out" />
                  }
                >
                  <MinusIcon />
                </TooltipTrigger>
                <TooltipContent side="left">Zoom out</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button variant="ghost" size="icon-sm" aria-label="Fit view" />
                  }
                >
                  <ArrowsOutSimpleIcon />
                </TooltipTrigger>
                <TooltipContent side="left">Fit view</TooltipContent>
              </Tooltip>

              <Separator className="my-0.5" />

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Command palette"
                    />
                  }
                >
                  <CommandIcon />
                </TooltipTrigger>
                <TooltipContent side="left">Command palette</TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Desktop / Tablet Docked Right Inspector */}
          {!isMobile && inspectorOpen && (
            <aside className="flex w-80 shrink-0 flex-col border-l border-border bg-card/40">
              <div className="flex h-11 items-center justify-between border-b border-border px-3.5">
                <span className="text-sm font-medium text-foreground">
                  Inspector
                </span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Close inspector"
                  onClick={() => setInspectorOpen(false)}
                >
                  <XIcon />
                </Button>
              </div>
              <InspectorBody />
            </aside>
          )}
        </div>
      </SidebarInset>

      {/* Mobile Bottom Sheet Inspector */}
      {isMobile && (
        <Sheet open={inspectorOpen} onOpenChange={setInspectorOpen}>
          <SheetContent side="bottom" className="h-[52dvh] rounded-t-2xl p-0">
            <SheetHeader className="border-b border-border px-4 py-3">
              <SheetTitle className="text-sm">Inspector</SheetTitle>
              <SheetDescription className="sr-only">
                Selection details
              </SheetDescription>
            </SheetHeader>
            <InspectorBody />
          </SheetContent>
        </Sheet>
      )}
    </SidebarProvider>
  );
}
