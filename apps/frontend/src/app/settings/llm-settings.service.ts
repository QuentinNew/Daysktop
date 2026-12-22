import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface SavedLlmSettings {
  baseUrl: string | null;
  model: string | null;
  hasApiKey: boolean;
}

export interface LlmSettingsUpdate {
  baseUrl: string;
  model: string;
  /** Omitted to keep the saved key, null to remove it. */
  apiKey?: string | null;
}

@Injectable({ providedIn: 'root' })
export class LlmSettingsService {
  private readonly http = inject(HttpClient);

  load(): Observable<SavedLlmSettings> {
    return this.http.get<SavedLlmSettings>('/api/settings/llm');
  }

  save(settings: LlmSettingsUpdate): Observable<SavedLlmSettings> {
    return this.http.put<SavedLlmSettings>('/api/settings/llm', settings);
  }

  test(settings: LlmSettingsUpdate): Observable<unknown> {
    return this.http.post('/api/ai/test-connection', settings);
  }
}
