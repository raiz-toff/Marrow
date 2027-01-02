import { docsLlms } from '@/lib/source';
import { AUTHOR_URL, DEFAULT_DESCRIPTION, SITE_URL } from '@/lib/seo';

export const revalidate = false;

const PREAMBLE = `# Marrow

> ${DEFAULT_DESCRIPTION}

- Canonical Docs: ${SITE_URL}
- Full Markdown Corpus: ${SITE_URL}/llms-full.txt
- shadcn/ui Registry Index: ${SITE_URL}/r/registry.json
- Community Topology Showcase: ${SITE_URL}/docs/showcase/community
- Source Repository: https://github.com/raiz-toff/Marrow
- CLI Package: \`npm i -g marrow-cli\`
- Author: Rajkumar Neupane (${AUTHOR_URL})

`;

export async function GET() {
  const index = await docsLlms.index();
  return new Response(`${PREAMBLE}${index}`, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Signal': 'search=yes, ai-input=yes, ai-train=no',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
