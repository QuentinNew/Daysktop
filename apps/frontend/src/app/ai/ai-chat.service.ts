import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

@Injectable({ providedIn: 'root' })
export class AiChatService {
  private readonly http = inject(HttpClient);

  /** Sends the conversation, ending with the new user message, and returns the reply. */
  send(messages: ChatTurn[]): Observable<string> {
    return this.http.post<{ text: string }>('/api/ai/chat', { messages }).pipe(map(({ text }) => text));
  }
}
