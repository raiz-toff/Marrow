import { RootProvider } from 'fumadocs-ui/provider/next';
import './global.css';
import { JetBrains_Mono, Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { Body } from '@/app/layout.client';
import { WebMCP } from '@/components/webmcp';
import { TooltipProvider } from '@/components/ui/tooltip';
import { cn } from "@/lib/utils";

if (process.env.NODE_ENV === 'development') {
  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    const msg = args.map((a) => (typeof a === 'string' ? a : a instanceof Error ? a.message : '')).join(' ');
    if (
      msg.includes('Encountered a script tag') ||
      msg.includes('Scripts inside React components are never executed')
    ) {
      return;
    }
    originalConsoleError.apply(console, args);
  };
}

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const mono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '600'],
});

export const metadata = {
  metadataBase: new URL('https://marrowdiagram.vercel.app'),
  title: {
    template: '%s | Marrow',
    default: 'Marrow — Declarative Network Topology Studio',
  },
  icons: { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/favicon.ico', sizes: '16x16 32x32 48x48' }] },
  description:
    'Compile declarative network topology YAML into interactive, offline, self-contained HTML network diagrams — plus 38 shadcn/ui hardware & topology components.',
  openGraph: {
    type: 'website',
    siteName: 'Marrow',
    title: 'Marrow — Declarative Network Topology Studio',
    description:
      'Zero drag-and-drop. Compile YAML into self-contained, interactive, offline HTML network diagrams and install 38 shadcn/ui hardware components.',
    url: 'https://marrowdiagram.vercel.app',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Marrow — Declarative Network Topology Studio',
    description:
      'Zero drag-and-drop. Compile YAML into self-contained, interactive, offline HTML network diagrams and install 38 shadcn/ui hardware components.',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#171717' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn(mono.variable, "font-sans", inter.variable)} suppressHydrationWarning>
      <body className="relative flex min-h-screen flex-col">
        <RootProvider theme={{ defaultTheme: 'system', enableSystem: true }}>
          <TooltipProvider>
            <WebMCP />
            <Body>{children}</Body>
          </TooltipProvider>
        </RootProvider>
      </body>
    </html>
  );
}
