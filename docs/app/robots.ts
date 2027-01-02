import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

const AI_SEARCH_BOTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'Claude-SearchBot',
  'PerplexityBot',
];

const AI_TRAINING_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'CCBot',
  'Google-Extended',
];

export default function robots(): MetadataRoute.Robots {
  const isNonProd =
    Boolean(process.env.VERCEL_ENV) && process.env.VERCEL_ENV !== 'production';

  if (isNonProd) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
      sitemap: `${SITE_URL}/sitemap.xml`,
    };
  }

  return {
    rules: [
      {
        userAgent: AI_SEARCH_BOTS,
        allow: '/',
        disallow: ['/api/', '/blocks/', '/demo/', '/s/*/raw'],
      },
      {
        userAgent: AI_TRAINING_BOTS,
        disallow: '/',
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/blocks/', '/demo/', '/s/*/raw'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
