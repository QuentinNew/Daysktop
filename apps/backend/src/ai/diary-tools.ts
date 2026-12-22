import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { getDefaultEnvironment, StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ChatError } from './chat.errors.js';
import type { LlmTool, ToolCall } from './llm-client.js';

const ARGUMENT_ERROR = /^MCP error -32602|^Backend request to \S+ failed: 400 /;

export interface DiaryTools {
  definitions: LlmTool[];
  call(toolCall: ToolCall): Promise<string>;
}

/** Runs `use` with the tools of the Daysktop MCP server, started for that single use. */
export async function withDiaryTools<T>(signal: AbortSignal, use: (tools: DiaryTools) => Promise<T>): Promise<T> {
  const client = new Client({ name: 'daysktop-backend', version: '0.0.1' });
  const failure = () => new ChatError(signal.aborted ? 'timeout' : 'toolsUnavailable');

  try {
    let definitions: LlmTool[];
    try {
      await client.connect(
        new StdioClientTransport({
          command: process.execPath,
          args: [resolve('../mcp-server/dist/main.js')],
          env: {
            ...getDefaultEnvironment(),
            DAYSKTOP_API_URL: `http://localhost:${process.env.PORT ?? 3000}/api`,
          },
        }),
        { signal },
      );
      const { tools } = await client.listTools(undefined, { signal });
      definitions = tools.map(({ name, description, inputSchema }) => ({
        type: 'function',
        function: { name, description, parameters: inputSchema },
      }));
    } catch {
      throw failure();
    }

    return await use({
      definitions,
      call: async ({ function: { name, arguments: json } }) => {
        let args: Record<string, unknown>;
        try {
          args = JSON.parse(json || '{}') as Record<string, unknown>;
        } catch {
          return 'Error: the tool arguments are not valid JSON.';
        }
        try {
          const { content, isError } = await client.callTool({ name, arguments: args }, undefined, { signal });
          const result = (content as { text?: string }[]).map(({ text }) => text ?? '').join('\n');
          if (isError && !ARGUMENT_ERROR.test(result)) {
            throw new Error(result);
          }
          return result;
        } catch {
          throw failure();
        }
      },
    });
  } finally {
    await client.close();
  }
}
