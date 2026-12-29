import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';

const BASE = 'https://marrowdiagram.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const docEntries: MetadataRoute.Sitemap = source.getPages().map((page) => ({
    url: `${BASE}${page.url}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: page.url.startsWith('/docs/ui') ? 0.8 : 0.7,
  }));

  return [
    {
      url: BASE,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${BASE}/docs/showcase/community`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    ...docEntries,
  ];
}
