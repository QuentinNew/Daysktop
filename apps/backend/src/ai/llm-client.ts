import type { LlmConnection } from '../settings/llm-connection.js';
import { ChatError } from './chat.errors.js';

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export type LlmMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };

export interface LlmTool {
  type: 'function';
  function: { name: string; description?: string; parameters: unknown };
}

export interface LlmRequest {
  messages: LlmMessage[];
  tools?: LlmTool[];
  max_tokens?: number;
}

interface CompletionBody {
  choices?: { message?: { content?: string | null; tool_calls?: ToolCall[] } }[];
  error?: { message?: string } | string;
}

function errorMessage(body: CompletionBody | null, text: string): string {
  const error = body?.error;
  return (typeof error === 'string' ? error : error?.message) ?? text.slice(0, 300);
}

function parseJson(text: string): CompletionBody | null {
  try {
    return JSON.parse(text) as CompletionBody;
  } catch {
    return null;
  }
}

/** Calls the chat completions endpoint shared by Ollama, LM Studio, llama.cpp and hosted providers. */
export async function completeChat(connection: LlmConnection, request: LlmRequest, signal: AbortSignal) {
  let response: Response;
  let text: string;
  try {
    response = await fetch(`${connection.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(connection.apiKey && { Authorization: `Bearer ${connection.apiKey}` }),
      },
      body: JSON.stringify({ model: connection.model, ...request }),
      signal,
    });
    text = await response.text();
  } catch {
    throw new ChatError(signal.aborted ? 'timeout' : 'unreachable');
  }

  const body = parseJson(text);
  const message = body?.choices?.[0]?.message;
  if (!response.ok || !message) {
    throw new ChatError('llmError', errorMessage(body, text) || `HTTP ${response.status}`);
  }
  return { content: message.content ?? '', toolCalls: message.tool_calls ?? [] };
}
