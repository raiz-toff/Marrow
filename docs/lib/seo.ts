import type { Metadata } from 'next';

export const SITE_URL = 'https://marrowdiagram.vercel.app';
export const AUTHOR_URL = 'https://www.rajkumarneupane.com';
export const PERSON_ID = `${AUTHOR_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const SOFTWARE_ID = `${SITE_URL}/#software`;
export const SOURCE_ID = `${SITE_URL}/#source`;
export const TWITTER_HANDLE = '@Raiztoff';
export const SITE_LOCALE = 'en_CA';
export const DEFAULT_TITLE = 'Marrow Declarative Network Topology Compiler';
export const DEFAULT_DESCRIPTION =
  'Compile declarative network topology YAML into self-contained, interactive offline HTML diagrams and install 38 shadcn/ui hardware components.';

export function canonicalUrl(pathname = '/'): string {
  if (!pathname || pathname === '/') return SITE_URL;
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${SITE_URL}${clean.replace(/\/+$/, '')}`;
}

export function buildPageMetadata(opts: {
  title: string;
  description?: string;
  pathname: string;
  imagePath?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
}): Metadata {
  const description = opts.description || DEFAULT_DESCRIPTION;
  const url = canonicalUrl(opts.pathname);
  const imageUrl = opts.imagePath
    ? opts.imagePath.startsWith('http')
      ? opts.imagePath
      : `${SITE_URL}${opts.imagePath.startsWith('/') ? '' : '/'}${opts.imagePath}`
    : `${SITE_URL}/opengraph-image`;

  return {
    title: opts.title,
    description,
    alternates: {
      canonical: url,
    },
    ...(opts.noIndex
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
    openGraph: {
      type: opts.type ?? 'article',
      locale: SITE_LOCALE,
      siteName: 'Marrow',
      title: opts.title,
      description,
      url,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: opts.title,
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: TWITTER_HANDLE,
      creator: TWITTER_HANDLE,
      title: opts.title,
      description,
      images: [imageUrl],
    },
  };
}

export function buildPersonNode() {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: 'Rajkumar Neupane',
    url: AUTHOR_URL,
    sameAs: [
      'https://github.com/raiz-toff',
      'https://x.com/Raiztoff',
      AUTHOR_URL,
    ],
  };
}

export function buildHomeJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildPersonNode(),
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: 'Marrow',
        url: SITE_URL,
        description: DEFAULT_DESCRIPTION,
        inLanguage: 'en-CA',
        publisher: { '@id': PERSON_ID },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': SOFTWARE_ID,
        name: 'Marrow',
        url: SITE_URL,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Linux, macOS, Windows',
        description: DEFAULT_DESCRIPTION,
        license: 'https://opensource.org/licenses/MIT',
        author: { '@id': PERSON_ID },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
      {
        '@type': 'SoftwareSourceCode',
        '@id': SOURCE_ID,
        name: 'Marrow',
        codeRepository: 'https://github.com/raiz-toff/Marrow',
        programmingLanguage: ['TypeScript', 'YAML'],
        runtimePlatform: 'Node.js >= 24',
        license: 'https://opensource.org/licenses/MIT',
        author: { '@id': PERSON_ID },
        targetProduct: { '@id': SOFTWARE_ID },
      },
    ],
  };
}

function humanizeSegment(seg: string): string {
  if (seg === 'ui') return 'UI Components';
  if (seg === 'cli') return 'CLI';
  return seg
    .split('-')
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

export function buildDocJsonLd(opts: {
  title: string;
  description?: string;
  pathname: string;
  slugs: string[];
  isCollection?: boolean;
}) {
  const url = canonicalUrl(opts.pathname);
  const crumbs: Array<{ '@type': 'ListItem'; position: number; name: string; item: string }> = [
    { '@type': 'ListItem', position: 1, name: 'Marrow', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Docs', item: `${SITE_URL}/docs` },
  ];

  let acc = '/docs';
  opts.slugs.forEach((seg, idx) => {
    acc += `/${seg}`;
    const isLast = idx === opts.slugs.length - 1;
    crumbs.push({
      '@type': 'ListItem',
      position: crumbs.length + 1,
      name: isLast ? opts.title : humanizeSegment(seg),
      item: canonicalUrl(acc),
    });
  });

  const pageType = opts.isCollection ? 'CollectionPage' : 'TechArticle';

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildPersonNode(),
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: crumbs,
      },
      {
        '@type': pageType,
        '@id': `${url}#article`,
        headline: opts.title,
        name: opts.title,
        description: opts.description || DEFAULT_DESCRIPTION,
        url,
        inLanguage: 'en-CA',
        author: { '@id': PERSON_ID },
        publisher: { '@id': PERSON_ID },
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
    ],
  };
}
