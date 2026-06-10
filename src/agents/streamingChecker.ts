import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import * as path from 'path';
import { PsychoProfile } from './profiler';
import { matchShows, ShowRecommendation } from './showMatcher';

export interface AvailableShow extends ShowRecommendation {
  platforms: string[];
}

interface StreamingResult {
  available: boolean;
  platforms: string[];
}

function resolveServerLauncher(): { command: string; args: string[] } {
  const tsServerPath = path.resolve(__dirname, '../mcp/streamingServer.ts');
  const jsServerPath = path.resolve(__dirname, '../mcp/streamingServer.js');

  const fs = require('fs') as typeof import('fs');

  if (fs.existsSync(jsServerPath)) {
    return { command: process.execPath, args: [jsServerPath] };
  }

  let tsxCli: string | null = null;
  try {
    tsxCli = require.resolve('tsx/cli');
  } catch {
    try {
      tsxCli = require.resolve('tsx');
    } catch {
      tsxCli = null;
    }
  }

  if (tsxCli) {
    return { command: process.execPath, args: [tsxCli, tsServerPath] };
  }

  return { command: process.execPath, args: ['--import', 'tsx', tsServerPath] };
}

async function createMcpClient(): Promise<{ client: Client; close: () => Promise<void> }> {
  const { command, args } = resolveServerLauncher();

  const transport = new StdioClientTransport({
    command,
    args,
    env: { ...process.env } as Record<string, string>,
  });

  const client = new Client(
    { name: 'datenight-matcher', version: '1.0.0' },
    { capabilities: {} }
  );

  await client.connect(transport);

  const close = async (): Promise<void> => {
    try {
      await client.close();
    } catch {
      // ignore
    }
  };

  return { client, close };
}

async function checkOne(client: Client, title: string): Promise<StreamingResult> {
  const res = await client.callTool({
    name: 'check_streaming',
    arguments: { title },
  });

  const content = (res.content as Array<{ type: string; text?: string }> | undefined) ?? [];
  const first = content[0];
  if (!first || first.type !== 'text' || !first.text) {
    return { available: false, platforms: [] };
  }
  try {
    return JSON.parse(first.text) as StreamingResult;
  } catch {
    return { available: false, platforms: [] };
  }
}

export async function filterByStreaming(
  psycho: PsychoProfile,
  initialRecs: ShowRecommendation[]
): Promise<AvailableShow[]> {
  const MAX_REROLLS = 2;
  const MIN_REQUIRED = 2;

  const { client, close } = await createMcpClient();

  try {
    let currentRecs = initialRecs;
    const excluded: string[] = [];
    const accepted: AvailableShow[] = [];

    for (let attempt = 0; attempt <= MAX_REROLLS; attempt++) {
      for (const rec of currentRecs) {
        if (accepted.some((a) => a.title.toLowerCase() === rec.title.toLowerCase())) continue;
        excluded.push(rec.title);

        try {
          const streaming = await checkOne(client, rec.title);
          if (streaming.available && streaming.platforms.length > 0) {
            accepted.push({ ...rec, platforms: streaming.platforms });
          }
        } catch (err) {
          process.stderr.write(
            `streamingChecker: check failed for "${rec.title}": ${(err as Error).message}\n`
          );
        }
      }

      if (accepted.length >= MIN_REQUIRED) break;
      if (attempt === MAX_REROLLS) break;

      try {
        const reroll = await matchShows(psycho, excluded);
        currentRecs = reroll.recommendations;
      } catch (err) {
        process.stderr.write(
          `streamingChecker: reroll failed: ${(err as Error).message}\n`
        );
        break;
      }
    }

    return accepted;
  } finally {
    await close();
  }
}
