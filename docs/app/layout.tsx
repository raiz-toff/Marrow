import { RootProvider } from 'fumadocs-ui/provider/next';
import './global.css';
import { Figtree, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { Body } from '@/app/layout.client';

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

const figtree = Figtree({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
});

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
    'Compile declarative network topology YAML into interactive, offline, self-contained HTML network diagrams.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#09090b' },
    { media: '(prefers-color-scheme: light)', color: '#f8f8f6' },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${figtree.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="relative flex min-h-screen flex-col">
        <RootProvider theme={{ defaultTheme: 'system', enableSystem: true }}>
          <Body>{children}</Body>
        </RootProvider>
      </body>
    </html>
  );
}
