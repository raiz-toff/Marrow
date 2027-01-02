import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';
import { canonicalUrl, SITE_URL } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const seen = new Set<string>([SITE_URL]);

  const entries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];

  for (const page of source.getPages()) {
    const url = canonicalUrl(page.url);
    if (seen.has(url)) continue;
    seen.add(url);

    const isCommunity = page.url === '/docs/showcase/community';
    const isUi = page.url.startsWith('/docs/ui');
    entries.push({
      url,
      lastModified: now,
      changeFrequency: isCommunity ? 'daily' : 'weekly',
      priority: isCommunity ? 0.85 : isUi ? 0.8 : 0.7,
    });
  }

  return entries;
}
