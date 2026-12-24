import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { getEntries, getEntriesByDate, searchEntries, type AiEntry } from './backend-client.js';

// Must match MAX_RESULTS in the backend (apps/backend/src/ai/ai.service.ts).
const MAX_RESULTS = 30;
const MAX_RESULTS_NOTE = `Returns at most ${MAX_RESULTS} entries, the most recent first; a warning tells when older ones may be missing.`;
const DATE_DESCRIPTION = 'Date in YYYY-MM-DD format';

function entriesResult(entries: AiEntry[]) {
  const content = [{ type: 'text' as const, text: JSON.stringify(entries) }];
  const oldest = entries.at(-1);
  if (oldest && entries.length >= MAX_RESULTS) {
    content.push({
      type: 'text',
      text: `WARNING: incomplete results. Only the ${MAX_RESULTS} most recent entries are listed, down to ${oldest.date}. Older ones may be missing: before counting or concluding, call this tool again with the same filters and "to" set to ${oldest.date}, until this warning is gone. The entries of ${oldest.date} may be listed again: count each id once.`,
    });
  }
  return { content };
}

const server = new McpServer({
  name: 'daysktop-mcp-server',
  version: '0.0.1',
});

server.registerTool(
  'get_entries_by_date',
  {
    title: 'Get the journal entries for a day',
    description: 'Get the journal entries for a single day, from the earliest to the latest. A day can have several entries, or none if nothing was journaled that day.',
    inputSchema: {
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, DATE_DESCRIPTION).describe(DATE_DESCRIPTION),
    },
  },
  async ({ date }) => {
    const entries = await getEntriesByDate(date);
    return { content: [{ type: 'text', text: JSON.stringify(entries) }] };
  },
);

server.registerTool(
  'get_entries',
  {
    title: 'Get journal entries in a date range',
    description: `List daily journal entries between two dates (inclusive). ${MAX_RESULTS_NOTE}`,
    inputSchema: {
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, DATE_DESCRIPTION).describe(`Start date (inclusive). ${DATE_DESCRIPTION}`),
      to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, DATE_DESCRIPTION).describe(`End date (inclusive). ${DATE_DESCRIPTION}`),
    },
  },
  async ({ from, to }) => {
    const entries = await getEntries(from, to);
    return entriesResult(entries);
  },
);

server.registerTool(
  'search_entries',
  {
    title: 'Search journal entries',
    description: `Search daily journal entries by mood, activities, and/or a keyword in the note. All filters are optional and combine together (AND); multiple activities match if the entry has any of them (OR). ${MAX_RESULTS_NOTE}`,
    inputSchema: {
      mood: z.string().optional().describe('Mood name, case-insensitive substring match (e.g. "happy")'),
      activities: z
        .array(z.string())
        .optional()
        .describe('Activity names; an entry matches if it has any of them (OR)'),
      keyword: z.string().optional().describe('Keyword to search for in the entry note, case-insensitive'),
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, DATE_DESCRIPTION).optional().describe(`Start date (inclusive). ${DATE_DESCRIPTION}`),
      to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, DATE_DESCRIPTION).optional().describe(`End date (inclusive). ${DATE_DESCRIPTION}`),
    },
  },
  async (params) => {
    const entries = await searchEntries(params);
    return entriesResult(entries);
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
