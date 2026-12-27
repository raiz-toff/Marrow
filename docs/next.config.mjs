import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  experimental: {
    agentUpgrade: 'security',
  },
  transpilePackages: ['@marrow/ui'],
  outputFileTracingRoot: repoRoot,
  serverExternalPackages: [
    'libavoid-js',
    'elkjs',
    '@marrow/diagnostics',
    '@marrow/icons',
    '@marrow/layout',
    '@marrow/lint',
    '@marrow/metrics',
    '@marrow/model',
    '@marrow/render-svg',
    '@marrow/runtime',
    '@marrow/scene',
    '@marrow/schema',
    '@marrow/site',
    '@marrow/visual',
  ],
  outputFileTracingIncludes: {
    '/api/share': ['../icon-packs/**/*', '../packages/runtime/dist/**/*'],
  },
  // LAN hosts allowed to reach the dev server's HMR and assets (Next blocks cross-origin dev requests by default)
  allowedDevOrigins: ['10.10.20.110', '10.10.20.115', '10.10.30.38', 'coder', 'localhost', '127.0.0.1'],
  async rewrites() {
    return {
      beforeFiles: [
        // HTTP content negotiation for shadcn CLI root hosting (`shadcn list https://marrowdiagram.vercel.app`)
        {
          source: '/',
          has: [
            {
              type: 'header',
              key: 'accept',
              value: '(.*)application/vnd\\.shadcn\\.v1\\+json(.*)',
            },
          ],
          destination: '/r/registry.json',
        },
        {
          source: '/',
          has: [
            {
              type: 'header',
              key: 'user-agent',
              value: 'shadcn',
            },
          ],
          destination: '/r/registry.json',
        },
        // Legacy shadcn clients request /r/styles/<style>/<name>.json.
        {
          source: '/r/styles/:style/:name.json',
          destination: '/r/:name.json',
        },
      ],
    };
  },
  async headers() {
    return [
      {
        source: '/',
        headers: [{ key: 'Vary', value: 'Accept, User-Agent' }],
      },
    ];
  },
  async redirects() {
    return [
      // the demo studio moved into the showcase
      { source: '/demo', destination: '/docs/showcase/studio', permanent: true },
      { source: '/docs/demo', destination: '/docs/showcase/studio', permanent: true },
      {
        source: '/getting-started',
        destination: '/docs/getting-started/quickstart',
        permanent: false,
      },
      {
        source: '/guides',
        destination: '/docs/guides/authoring',
        permanent: false,
      },
      {
        source: '/ui',
        destination: '/docs/ui',
        permanent: false,
      },
      {
        source: '/docs/ui/design-system',
        destination: '/docs/ui/theming',
        permanent: true,
      },
      {
        source: '/components',
        destination: '/docs/ui',
        permanent: true,
      },
      {
        source: '/docs/components',
        destination: '/docs/ui',
        permanent: true,
      },
      {
        source: '/docs/components/:slug*',
        destination: '/docs/ui/:slug*',
        permanent: true,
      },
      {
        source: '/docs/community',
        destination: '/docs/showcase/community',
        permanent: true,
      },
      {
        source: '/reference',
        destination: '/docs/reference/schema',
        permanent: false,
      },
      {
        source: '/agents',
        destination: '/docs/agents/golden-loop',
        permanent: false,
      },
      {
        source: '/decisions',
        destination: '/docs/decisions/overview',
        permanent: false,
      },
    ];
  },
};

export default withMDX(config);
