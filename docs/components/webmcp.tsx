'use client';

import { useEffect } from 'react';
import { useRouter } from 'fumadocs-core/framework';

interface ModelContextTool<Input> {
  name: string;
  title?: string;
  description: string;
  inputSchema?: object;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Input, options: { signal: AbortSignal }) => Promise<unknown>;
}

declare global {
  interface Document {
    /** WebMCP, see https://webmachinelearning.github.io/webmcp/ */
    modelContext?: {
      registerTool: <Input>(
        tool: ModelContextTool<Input>,
        options?: { signal?: AbortSignal },
      ) => Promise<void>;
    };
  }
}

async function fetchText(path: string, signal: AbortSignal) {
  const res = await fetch(path, { signal });
  if (!res.ok) throw new Error(`not found: ${path}`);
  return res.text();
}

async function searchDocs(query: string, signal: AbortSignal) {
  const res = await fetch(`/api/search?query=${encodeURIComponent(query)}`, { signal });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<unknown>;
}

/** Exposes Marrow docs search, read, and navigation tools to browser AI agents via WebMCP. */
export function WebMCP() {
  const router = useRouter();

  useEffect(() => {
    const context = document.modelContext;
    if (!context) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };

    const tools: ModelContextTool<never>[] = [
      {
        name: 'search_docs',
        title: 'Search Marrow Docs',
        description: 'Search Marrow documentation pages and headings with their URLs',
        inputSchema: {
          type: 'object',
          properties: { query: { type: 'string' } },
          required: ['query'],
        },
        annotations: { readOnlyHint: true },
        async execute({ query }: { query: string }, { signal }) {
          return searchDocs(query, signal);
        },
      },
      {
        name: 'list_pages',
        title: 'List Marrow Docs Pages',
        description: 'List all Marrow documentation pages with links to their Markdown',
        annotations: { readOnlyHint: true },
        async execute(_, { signal }) {
          return fetchText('/llms.txt', signal);
        },
      },
      {
        name: 'read_page',
        title: 'Read Marrow Docs Page',
        description: 'Read a Marrow docs page as Markdown by its URL',
        inputSchema: {
          type: 'object',
          properties: { url: { type: 'string' } },
          required: ['url'],
        },
        annotations: { readOnlyHint: true },
        async execute({ url }: { url: string }, { signal }) {
          const path = url.replace(/[?#].*$/, '');
          return fetchText(/\.(md|txt)$/.test(path) ? path : `${path}.md`, signal);
        },
      },
      {
        name: 'open_page',
        title: 'Open Marrow Docs Page',
        description: 'Navigate to a Marrow docs page by its URL',
        inputSchema: {
          type: 'object',
          properties: { url: { type: 'string' } },
          required: ['url'],
        },
        async execute({ url }: { url: string }) {
          await router.push(url);
          return `opened ${url}`;
        },
      },
    ];

    for (const tool of tools) {
      context.registerTool(tool, options).catch((error: unknown) => {
        if (error !== controller.signal.reason) console.error(error);
      });
    }

    return () => controller.abort();
  }, [router]);

  return null;
}
