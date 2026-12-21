import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** What the LLM did before answering, in order. */
export type ChatStep = { type: 'thought'; text: string } | { type: 'tool'; name: string; arguments: string };

export interface ChatReply {
  text: string;
  steps: ChatStep[];
}

@Injectable({ providedIn: 'root' })
export class AiChatService {
  private readonly http = inject(HttpClient);

  /** Sends the conversation, ending with the new user message, and returns the reply. */
  send(messages: ChatTurn[]): Observable<ChatReply> {
    return this.http.post<ChatReply>('/api/ai/chat', { messages });
  }
}
