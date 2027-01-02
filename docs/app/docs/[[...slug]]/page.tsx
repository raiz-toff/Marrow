import { source } from '@/lib/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/spacious/page';
import { notFound } from 'next/navigation';
import { getMDXComponents } from '@/components/mdx';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { getPageImageUrl, getPageMarkdownUrl, gitConfig } from '@/lib/shared';
import { buildDocJsonLd, buildPageMetadata, SITE_URL } from '@/lib/seo';

export default async function Page(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const { body: MDX, toc } = await page.data.load();
  const markdownUrl = getPageMarkdownUrl(page).url;
  const isUiPage = params.slug?.[0] === 'ui';
  const slugs = page.slugs;
  const isCollection =
    slugs.length <= 1 ||
    page.url === '/docs/showcase/community' ||
    page.path.endsWith('/index.mdx');
  const jsonLd = buildDocJsonLd({
    title: page.data.title,
    description: page.data.description,
    pathname: page.url,
    slugs,
    isCollection,
  });

  return (
    <DocsPage toc={toc} full={page.data.full}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {isUiPage && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-border bg-card px-3.5 py-2.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="size-1.5 shrink-0 rounded-full bg-[#b45309] dark:bg-[#f2af54]"
              aria-hidden="true"
            />
            <span className="rounded-lg bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              Beta
            </span>
            <span className="text-foreground/90">
              Active development — polishing every component to align cleanly across the registry and compiler.
            </span>
          </div>
          <a
            href={`https://github.com/${gitConfig.user}/${gitConfig.repo}/issues/new?template=hardware_request.yml`}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
          >
            Request hardware →
          </a>
        </div>
      )}
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      <div className="flex flex-row gap-2 items-center border-b pb-6 mb-4">
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptionsPopover
          markdownUrl={markdownUrl}
          githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/docs/content/docs/${page.path}`}
        />
      </div>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            a: createRelativeLink(source, page),
          })}
        />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const meta = buildPageMetadata({
    title: page.data.title,
    description: page.data.description,
    pathname: page.url,
    imagePath: getPageImageUrl(page).url,
    type: 'article',
  });

  return {
    ...meta,
    alternates: {
      ...meta.alternates,
      types: {
        'text/markdown': `${SITE_URL}${page.url}.md`,
      },
    },
  };
}
