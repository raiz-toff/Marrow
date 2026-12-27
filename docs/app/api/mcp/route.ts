import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { registerSearchTool, registerSourceTools } from 'fumadocs-core/mcp';
import { createFromSource } from 'fumadocs-core/search/server';
import { docsLlms, source } from '@/lib/source';

// Shared across requests; search index is built lazily on first query
const search = createFromSource(source);

const handler = createMcpHandler(() => {
  const mcp = new McpServer(
    {
      name: 'marrow-docs',
      version: '1.0.0',
    },
    // Tools are static; disabling listChanged avoids holding serverless streams open
    { capabilities: { tools: { listChanged: false } } },
  );

  registerSourceTools(mcp, source, docsLlms);
  registerSearchTool(mcp, search);

  return mcp;
});

export async function GET(request: Request) {
  return handler.fetch(request);
}

export async function POST(request: Request) {
  return handler.fetch(request);
}

export async function DELETE(request: Request) {
  return handler.fetch(request);
}
