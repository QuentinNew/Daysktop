import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AiModule } from '../src/ai/ai.module.js';
import { AiService } from '../src/ai/ai.service.js';
import { ChatService, MAX_HISTORY, MAX_TOOL_CALLS } from '../src/ai/chat.service.js';
import { ExportModule } from '../src/export/export.module.js';
import { ExportService } from '../src/export/export.service.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface LlmCall {
  authorization?: string;
  body: { model: string; messages: { role: string; content: string }[]; tools?: { function: { name: string } }[] };
}

const answer = (content: string) => ({ choices: [{ message: { role: 'assistant', content } }] });
const toolCall = (name: string, args: string) => ({
  choices: [
    { message: { content: null, tool_calls: [{ id: 'call_1', type: 'function', function: { name, arguments: args } }] } },
  ],
});

// Uses the real MCP server: apps/mcp-server must be built.
describe('Chat (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let chatService: ChatService;
  let llm: Server;
  let baseUrl: string;
  let calls: LlmCall[];
  let respond: (call: LlmCall) => { status?: number; headers?: Record<string, string>; body: unknown } | null;
  const initialPort = process.env.PORT;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [PrismaModule, AiModule, ExportModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0);
    process.env.PORT = String((app.getHttpServer().address() as AddressInfo).port);
    prisma = app.get(PrismaService);
    chatService = app.get(ChatService);

    llm = createServer((req, res) => {
      let data = '';
      req.on('data', (chunk) => (data += chunk));
      req.on('end', () => {
        const call = { authorization: req.headers.authorization, body: JSON.parse(data) as LlmCall['body'] };
        calls.push(call);
        const response = respond(call);
        if (response) {
          res.writeHead(response.status ?? 200, response.headers).end(JSON.stringify(response.body));
        }
      });
    });
    await new Promise<void>((done) => llm.listen(0, '127.0.0.1', done));
    baseUrl = `http://127.0.0.1:${(llm.address() as AddressInfo).port}/v1`;
  });

  afterAll(async () => {
    llm.closeAllConnections();
    llm.close();
    await app.close();
    if (initialPort === undefined) {
      delete process.env.PORT;
    } else {
      process.env.PORT = initialPort;
    }
  });

  beforeEach(async () => {
    calls = [];
    respond = () => ({ body: answer('Hello') });
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "entries", "activities", "moods", "groups", "users" RESTART IDENTITY CASCADE',
    );
    await prisma.user.create({ data: { username: 'default' } });
  });

  const api = () => request(app.getHttpServer());
  const save = (settings: object = {}) => api().put('/api/settings/llm').send({ baseUrl, model: 'qwen', ...settings });
  const chat = (...contents: string[]) =>
    api()
      .post('/api/ai/chat')
      .send({ messages: contents.map((content) => ({ role: 'user', content })) });

  describe('settings', () => {
    it('starts empty, then returns what was saved without the API key', async () => {
      expect((await api().get('/api/settings/llm')).body).toEqual({ baseUrl: null, model: null, hasApiKey: false });

      await save({ baseUrl: ` ${baseUrl}/ `, apiKey: 'secret' }).expect(200);

      expect((await api().get('/api/settings/llm')).body).toEqual({ baseUrl, model: 'qwen', hasApiKey: true });
    });

    it('keeps the API key when it is not sent and removes it when null', async () => {
      await save({ apiKey: 'secret' });
      expect((await save()).body.hasApiKey).toBe(true);
      expect((await save({ apiKey: null })).body.hasApiKey).toBe(false);
    });

    it('keeps the API key for another path of the same server only', async () => {
      await save({ apiKey: 'secret' });
      expect((await save({ baseUrl: `${baseUrl}/other` }).expect(200)).body.hasApiKey).toBe(true);
      await save({ baseUrl: 'http://127.0.0.1:1/v1' }).expect(400);
      expect((await api().get('/api/settings/llm')).body).toMatchObject({ baseUrl: `${baseUrl}/other`, hasApiKey: true });
      expect((await save({ baseUrl: 'http://127.0.0.1:1/v1', apiKey: null }).expect(200)).body.hasApiKey).toBe(false);
    });

    it.each([{ baseUrl: 'localhost:11434' }, { baseUrl: 'file:///etc' }, { model: ' ' }, { apiKey: '' }])(
      'rejects %o',
      async (settings) => {
        await save(settings).expect(400);
      },
    );

    it('stays out of the export', async () => {
      await save({ apiKey: 'secret' });
      expect((await app.get(ExportService).exportBackup(1)).settings).toEqual({ language: null, musicAutoplay: true });
    });
  });

  describe('chat', () => {
    it('answers with the reply of the LLM', async () => {
      await save({ apiKey: 'secret' });

      const response = await chat('Hi').expect(200);

      expect(response.body).toEqual({ text: 'Hello', steps: [] });
      expect(calls).toHaveLength(1);
      expect(calls[0].authorization).toBe('Bearer secret');
      expect(calls[0].body.model).toBe('qwen');
      expect(calls[0].body.messages.at(-1)).toEqual({ role: 'user', content: 'Hi' });
      expect(calls[0].body.tools?.map((tool) => tool.function.name)).toEqual([
        'get_entries_by_date',
        'get_entries',
        'search_entries',
      ]);
    });

    it('gives the LLM the entries it asks for through the MCP server', async () => {
      await save();
      const entry = await prisma.entry.create({
        data: { userId: 1, localDate: new Date('2026-08-31'), note: 'Went hiking' },
      });
      respond = ({ body }) =>
        body.messages.at(-1)?.role === 'tool'
          ? { body: answer(`Hiking on <entry id=${entry.id} />`) }
          : { body: toolCall('get_entries_by_date', '{"date":"2026-08-31"}') };

      const response = await chat('What did I do?').expect(200);

      expect(response.body.text).toBe(`Hiking on <entry id=${entry.id} />`);
      expect(JSON.parse(calls[1].body.messages.at(-1)!.content)).toMatchObject([{ id: entry.id, note: 'Went hiking' }]);
    });

    it.each([
      [29, false],
      [30, true],
    ])('with %i entries, warns the LLM that some may be missing: %s', async (count, warned) => {
      await save();
      await prisma.entry.createMany({
        data: Array.from({ length: count }, (_, i) => ({ userId: 1, localDate: new Date(Date.UTC(2026, 0, i + 1)) })),
      });
      respond = ({ body }) =>
        body.messages.at(-1)?.role === 'tool'
          ? { body: answer('Done') }
          : { body: toolCall('get_entries', '{"from":"2026-01-01","to":"2026-01-31"}') };

      await chat('Hi').expect(200);

      const result = calls[1].body.messages.at(-1)!.content;
      expect(result.includes('down to 2026-01-01')).toBe(warned);
    });

    it.each(['reasoning', 'reasoning_content'])('returns the thoughts (%s) and tool calls in order', async (field) => {
      await save();
      const args = '{"date":"2026-08-31"}';
      respond = ({ body }) => {
        const isLast = body.messages.at(-1)?.role === 'tool';
        const response = isLast ? answer('Nothing') : toolCall('get_entries_by_date', args);
        Object.assign(response.choices[0].message, { [field]: isLast ? 'No entry' : 'Look it up' });
        return { body: response };
      };

      expect((await chat('Hi').expect(200)).body.steps).toEqual([
        { type: 'thought', text: 'Look it up' },
        { type: 'tool', name: 'get_entries_by_date', arguments: args },
        { type: 'thought', text: 'No entry' },
      ]);
    });

    it.each(['not json', '{"date":"yesterday"}', '{"date":"2026-13-01"}'])('lets the LLM recover from bad tool arguments: %s', async (args) => {
      await save();
      respond = ({ body }) =>
        body.messages.at(-1)?.role === 'tool'
          ? { body: answer('Sorry') }
          : { body: toolCall('get_entries_by_date', args) };

      expect((await chat('Hi').expect(200)).body.text).toBe('Sorry');
    });

    it('forces an answer after too many tool calls', async () => {
      await save();
      respond = ({ body }) => ({
        body: body.tools ? toolCall('get_entries_by_date', '{"date":"2026-08-31"}') : answer('Done'),
      });

      expect((await chat('Hi').expect(200)).body.text).toBe('Done');
      expect(calls).toHaveLength(MAX_TOOL_CALLS + 1);
    });

    it('limits the tool calls asked at once', async () => {
      await save();
      const extra = 2;
      const batch = toolCall('get_entries_by_date', '{"date":"2026-08-31"}');
      const [call] = batch.choices[0].message.tool_calls;
      batch.choices[0].message.tool_calls = Array.from({ length: MAX_TOOL_CALLS + extra }, (_, i) => ({
        ...call,
        id: `call_${i}`,
      }));
      respond = ({ body }) => ({ body: body.tools ? batch : answer('Done') });
      const findByDate = vi.spyOn(app.get(AiService), 'findByDate');
      try {
        expect((await chat('Hi').expect(200)).body.steps).toHaveLength(MAX_TOOL_CALLS);
        expect(findByDate).toHaveBeenCalledTimes(MAX_TOOL_CALLS);
      } finally {
        findByDate.mockRestore();
      }
      const results = calls[1].body.messages.filter(({ role }) => role === 'tool');
      expect(results.filter(({ content }) => content.startsWith('Error'))).toHaveLength(extra);
      expect(results).toHaveLength(MAX_TOOL_CALLS + extra);
    });

    it('only sends the last messages', async () => {
      await save();

      await chat(...Array.from({ length: MAX_HISTORY + 5 }, (_, i) => `message ${i}`)).expect(200);

      const sent = calls[0].body.messages.filter(({ role }) => role !== 'system');
      expect(sent).toHaveLength(MAX_HISTORY);
      expect(sent[0].content).toBe('message 5');
    });

    it('rejects invalid messages', async () => {
      await chat().expect(400);
      await api().post('/api/ai/chat').send({ messages: [{ role: 'system', content: 'x' }] }).expect(400);
    });
  });

  describe('errors', () => {
    it('reports missing settings', async () => {
      expect((await chat('Hi').expect(409)).body.code).toBe('notConfigured');
    });

    it('reports an unreachable LLM', async () => {
      await save({ baseUrl: 'http://127.0.0.1:1/v1' });
      expect((await chat('Hi').expect(502)).body.code).toBe('unreachable');
    });

    it('relays the error of the LLM', async () => {
      await save();
      respond = () => ({ status: 404, body: { error: { message: 'model "qwen" not found' } } });
      expect((await chat('Hi').expect(502)).body).toEqual({ code: 'llmError', message: 'model "qwen" not found' });
    });

    it('does not follow redirects', async () => {
      await save();
      respond = () => ({ status: 307, headers: { location: `${baseUrl}/elsewhere` }, body: {} });
      expect((await chat('Hi').expect(502)).body).toEqual({
        code: 'llmError',
        message: `HTTP 307, redirects to ${baseUrl}/elsewhere`,
      });
      expect(calls).toHaveLength(1);
    });

    it('reports a failure of the diary API without sending it to the LLM', async () => {
      await save();
      respond = () => ({ body: toolCall('get_entries_by_date', '{"date":"2026-08-31"}') });
      const findByDate = vi.spyOn(app.get(AiService), 'findByDate').mockRejectedValue(new Error('Database down'));
      try {
        expect((await chat('Hi').expect(503)).body.code).toBe('toolsUnavailable');
      } finally {
        findByDate.mockRestore();
      }
      expect(calls).toHaveLength(1);
    });

    it('reports an LLM that is too slow', async () => {
      await save();
      respond = () => null;
      const { timeoutMs } = chatService;
      chatService.timeoutMs = 2000;
      try {
        expect((await chat('Hi').expect(504)).body.code).toBe('timeout');
      } finally {
        chatService.timeoutMs = timeoutMs;
      }
    });

    it('does not call the LLM when the MCP server cannot start', async () => {
      await save();
      const cwd = vi.spyOn(process, 'cwd').mockReturnValue('/nowhere/backend');
      try {
        expect((await chat('Hi').expect(503)).body.code).toBe('toolsUnavailable');
      } finally {
        cwd.mockRestore();
      }
      expect(calls).toHaveLength(0);
    });
  });

  describe('connection test', () => {
    const testConnection = (settings: object = {}) =>
      api().post('/api/ai/test-connection').send({ baseUrl, model: 'typed', ...settings });
    const lookup = () => ({ body: toolCall('get_entries_by_date', '{"date":"2026-01-01"}') });

    it('tests the typed settings with the saved API key, without saving them', async () => {
      await save({ apiKey: 'secret' });
      respond = lookup;

      await testConnection().expect(204);

      expect(calls[0].body.model).toBe('typed');
      expect(calls[0].authorization).toBe('Bearer secret');
      expect((await api().get('/api/settings/llm')).body.model).toBe('qwen');
    });

    it('never sends the saved API key to another server', async () => {
      await save({ baseUrl: 'http://127.0.0.1:1/v1', apiKey: 'secret' });
      await testConnection().expect(400);
      expect(calls).toHaveLength(0);
    });

    it('fails when the model does not call tools', async () => {
      expect((await testConnection().expect(502)).body.code).toBe('llmError');
    });

    it('fails when the diary cannot be read', async () => {
      respond = lookup;
      const findByDate = vi.spyOn(app.get(AiService), 'findByDate').mockRejectedValue(new Error('Database down'));
      try {
        expect((await testConnection().expect(503)).body.code).toBe('toolsUnavailable');
      } finally {
        findByDate.mockRestore();
      }
      expect(calls).toHaveLength(0);
    });

    it('reports the failure', async () => {
      respond = () => ({ status: 400, body: { error: { message: 'does not support tools' } } });
      expect((await testConnection().expect(502)).body).toEqual({
        code: 'llmError',
        message: 'does not support tools',
      });
    });
  });
});
