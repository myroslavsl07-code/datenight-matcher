import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import * as fs from 'fs';
import * as path from 'path';

interface CatalogEntry {
  title: string;
  genres: string[];
  vibe: string;
  netflix: boolean;
  hbo: boolean;
}

function loadCatalog(): CatalogEntry[] {
  const candidates = [
    path.resolve(__dirname, '../data/catalog.json'),
    path.resolve(__dirname, '../../src/data/catalog.json'),
    path.resolve(process.cwd(), 'src/data/catalog.json'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, 'utf-8');
        return JSON.parse(raw) as CatalogEntry[];
      }
    } catch {
      // try next
    }
  }
  throw new Error('catalog.json not found');
}

async function main(): Promise<void> {
  const catalog = loadCatalog();

  const server = new Server(
    { name: 'streaming-checker', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'check_streaming',
        description:
          'Check whether a show is available on Netflix or HBO. Returns availability and platforms.',
        inputSchema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Title of the show to check' },
          },
          required: ['title'],
        },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    if (req.params.name !== 'check_streaming') {
      throw new Error(`Unknown tool: ${req.params.name}`);
    }

    const args = req.params.arguments as { title?: string } | undefined;
    const title = args?.title;
    if (!title || typeof title !== 'string') {
      throw new Error('check_streaming requires a "title" string argument');
    }

    const entry = catalog.find(
      (c) => c.title.toLowerCase() === title.toLowerCase()
    );

    const platforms: string[] = [];
    let available = false;
    if (entry) {
      if (entry.netflix) platforms.push('Netflix');
      if (entry.hbo) platforms.push('HBO');
      available = platforms.length > 0;
    }

    const result = { available, platforms };

    return {
      content: [
        { type: 'text', text: JSON.stringify(result) },
      ],
    };
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(`streamingServer fatal: ${(err as Error).message}\n`);
  process.exit(1);
});
