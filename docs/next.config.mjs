import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isNonProdVercel =
  Boolean(process.env.VERCEL_ENV) && process.env.VERCEL_ENV !== 'production';

const BASELINE_SECURITY_HEADERS = [
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN',
  },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
  },
  {
    key: 'Content-Signal',
    value: 'search=yes, ai-input=yes, ai-train=no',
  },
  ...(isNonProdVercel
    ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
    : []),
];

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
  allowedDevOrigins: ['10.10.20.110', '10.10.20.115', '10.10.30.38', '100.94.141.30', 'coder', 'localhost', '127.0.0.1'],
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
        // Markdown content negotiation & .md suffixes for AI agents (seo-and-aeo.md §4.2)
        {
          source: '/',
          has: [
            {
              type: 'header',
              key: 'accept',
              value: '(.*)text/markdown(.*)',
            },
          ],
          destination: '/llms.txt',
        },
        {
          source: '/docs.md',
          destination: '/llms.txt',
        },
        {
          source: '/docs/:slug*.md',
          destination: '/llms.mdx/docs/:slug*/content.md',
        },
        {
          source: '/docs',
          has: [
            {
              type: 'header',
              key: 'accept',
              value: '(.*)text/markdown(.*)',
            },
          ],
          destination: '/llms.txt',
        },
        {
          source: '/docs/:slug+',
          has: [
            {
              type: 'header',
              key: 'accept',
              value: '(.*)text/markdown(.*)',
            },
          ],
          destination: '/llms.mdx/docs/:slug+/content.md',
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
        source: '/:path*',
        headers: BASELINE_SECURITY_HEADERS,
      },
      {
        source: '/',
        headers: [
          { key: 'Vary', value: 'Accept, User-Agent' },
          {
            key: 'Link',
            value: '</llms.txt>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"',
          },
        ],
      },
      {
        source: '/docs/:slug*',
        headers: [
          { key: 'Vary', value: 'Accept' },
          {
            key: 'Link',
            value: '</llms.txt>; rel="describedby"',
          },
        ],
      },
      // Standalone raw HTML diagram embeds & block iframes must not outrank parent docs pages (seo-and-aeo.md §1.4)
      {
        source: '/demo/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
      {
        source: '/blocks/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
      {
        source: '/spacious-preview.html',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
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
