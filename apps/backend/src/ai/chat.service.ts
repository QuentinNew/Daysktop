import { Injectable } from '@nestjs/common';
import type { LlmConnection } from '../settings/llm-connection.js';
import { SettingsService } from '../settings/settings.service.js';
import { ChatError } from './chat.errors.js';
import { withDiaryTools } from './diary-tools.js';
import { completeChat, type LlmMessage } from './llm-client.js';

export const MAX_HISTORY = 20;
export const MAX_TOOL_ROUNDS = 5;

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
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
    "Use the tools to read the user's diary entries whenever a question is about their life, days, moods or activities.",
    'Never invent an entry: if the tools return nothing or fail, say so.',
    'Each entry has an id. Always refer to a day by writing the tag <entry id=ID /> with the id of its entry, never its date: the app shows the tag as a clickable date.',
    'Example: for an entry {"id":12,"date":"2026-03-04","mood":"Good"}, write "Your mood was Good on <entry id=12 />."',
    "Reply briefly, in the language of the user's last message, in plain text without Markdown.",
  ].join('\n');
}

@Injectable()
export class ChatService {
  timeoutMs = 3 * 60 * 1000;

  constructor(private readonly settingsService: SettingsService) {}

  async reply(history: ChatMessage[]): Promise<string> {
    const connection = await this.settingsService.getLlmConnection();
    if (!connection) {
      throw new ChatError('notConfigured');
    }

    const signal = AbortSignal.timeout(this.timeoutMs);
    const messages: LlmMessage[] = [{ role: 'system', content: systemPrompt() }, ...history.slice(-MAX_HISTORY)];

    return withDiaryTools(signal, async (tools) => {
      for (let round = 0; ; round++) {
        // Without tools, the last round can only be an answer.
        const definitions = round < MAX_TOOL_ROUNDS ? tools.definitions : undefined;
        const { content, toolCalls } = await completeChat(connection, { messages, tools: definitions }, signal);

        if (toolCalls.length === 0 || !definitions) {
          if (content.trim() === '') {
            throw new ChatError('llmError', 'Empty answer');
          }
          return content.trim();
        }

        messages.push({ role: 'assistant', content, tool_calls: toolCalls });
        for (const toolCall of toolCalls) {
          messages.push({ role: 'tool', tool_call_id: toolCall.id, content: await tools.call(toolCall) });
        }
      }
    });
  }

  /** Checks everything a chat message needs: the diary tools, the LLM, its model and its tool support. */
  async testConnection(connection: LlmConnection): Promise<void> {
    const signal = AbortSignal.timeout(this.timeoutMs);
    await withDiaryTools(signal, (tools) =>
      completeChat(
        connection,
        { messages: [{ role: 'user', content: 'Hi' }], tools: tools.definitions, max_tokens: 1 },
        signal,
      ),
    );
  }
}
