import { Injectable } from '@nestjs/common';
import type { LlmConnection } from '../settings/llm-connection.js';
import { SettingsService } from '../settings/settings.service.js';
import { ChatError } from './chat.errors.js';
import { withDiaryTools } from './diary-tools.js';
import { completeChat, type LlmMessage } from './llm-client.js';

export const MAX_HISTORY = 20;
export const MAX_TOOL_CALLS = 10;

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** What the LLM did before answering, in order. */
export type ChatStep = { type: 'thought'; text: string } | { type: 'tool'; name: string; arguments: string };

export interface ChatReply {
  text: string;
  steps: ChatStep[];
}

function systemPrompt(): string {
  const today = new Date();
  const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  const weekday = today.toLocaleDateString('en', { weekday: 'long' });

  return [
    'You are the assistant of Daysktop, a personal diary app.',
    `Today is ${weekday} ${date}.`,
    "Use the tools to read the user's diary entries whenever a question or query is about their life, days, moods or activities.",
    'Never invent an entry: if the tools return nothing or fail, say so.',
    'Each entry has an id. Always refer to a day by writing the tag <entry id=ID /> with the id of its entry, NEVER its date or id except on <entry id=ID /> : the app shows the tag as a clickable date.',
    'Example: for an entry {"id":12,"date":"2026-03-04","mood":"Good"}, write "Your mood was Good on <entry id=12 />."',
    "Reply briefly, in the language of the user's last message.",
  ].join('\n');
}

@Injectable()
export class ChatService {
  timeoutMs = 3 * 60 * 1000;

  constructor(private readonly settingsService: SettingsService) {}

  async reply(history: ChatMessage[]): Promise<ChatReply> {
    const connection = await this.settingsService.getLlmConnection();
    if (!connection) {
      throw new ChatError('notConfigured');
    }

    const signal = AbortSignal.timeout(this.timeoutMs);
    const messages: LlmMessage[] = [{ role: 'system', content: systemPrompt() }, ...history.slice(-MAX_HISTORY)];
    const steps: ChatStep[] = [];

    return withDiaryTools(signal, async (tools) => {
      for (let callCount = 0; ;) {
        const definitions = callCount < MAX_TOOL_CALLS ? tools.definitions : undefined;
        const { content, thought, toolCalls } = await completeChat(
          connection,
          { messages, tools: definitions },
          signal,
        );
        if (thought) {
          steps.push({ type: 'thought', text: thought });
        }

        if (toolCalls.length === 0 || !definitions) {
          if (content.trim() === '') {
            throw new ChatError('llmError', 'Empty answer');
          }
          return { text: content.trim(), steps };
        }

        messages.push({ role: 'assistant', content, tool_calls: toolCalls });
        for (const toolCall of toolCalls) {
          if (callCount++ >= MAX_TOOL_CALLS) {
            messages.push({ role: 'tool', tool_call_id: toolCall.id, content: 'Error: too many tool calls.' });
            continue;
          }
          steps.push({ type: 'tool', name: toolCall.function.name, arguments: toolCall.function.arguments });
          messages.push({ role: 'tool', tool_call_id: toolCall.id, content: await tools.call(toolCall) });
        }
      }
    });
  }

  /** Checks everything a chat message needs: the diary tools, the LLM, its model and its tool support. */
  async testConnection(connection: LlmConnection): Promise<void> {
    const signal = AbortSignal.timeout(this.timeoutMs);
    await withDiaryTools(signal, async (tools) => {
      const lookup = { name: 'get_entries_by_date', arguments: '{"date":"2026-01-01"}' };
      await tools.call({ id: 'test', type: 'function', function: lookup });

      const content = `Call the tool ${lookup.name} with ${lookup.arguments}.`;
      const { toolCalls } = await completeChat(
        connection,
        { messages: [{ role: 'user', content }], tools: tools.definitions },
        signal,
      );
      if (toolCalls.length === 0) {
        throw new ChatError('llmError', 'The model did not call the tool it was asked to call');
      }
    });
  }
}
