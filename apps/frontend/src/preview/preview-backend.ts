import {
  FetchBackend,
  HttpBackend,
  HttpErrorResponse,
  HttpEvent,
  HttpParams,
  HttpRequest,
  HttpResponse,
  HttpStatusCode,
} from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { Entry } from '../app/entries/entry.model';
import { Settings } from '../app/settings/settings.service';
import { ACTIVITIES, MOODS } from './data/categories';
import { CHAT_REPLY } from './data/chat-reply';
import { ENTRIES } from './data/entries';
import { MEDIA, MEDIA_GROUPS } from './data/media';
import { PICTURES } from './data/pictures';
import { SONGS } from './data/songs';
import { PreviewNotifier } from './preview-notifier';

const CHAT_DELAY_MS = 800;

/** Stands in for the real backend: serves the sample data and refuses every modification. */
@Injectable()
export class PreviewBackend implements HttpBackend {
  private readonly network = inject(FetchBackend);
  private readonly notifier = inject(PreviewNotifier);

  private settings: Settings = { language: null, musicAutoplay: true, extendCalendarToPictures: false };

  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    if (!request.url.startsWith('/api/')) {
      return this.network.handle(request);
    }

    switch (`${request.method} ${request.url}`) {
      case 'GET /api/entries':
        return this.reply(searchEntries(request.params));
      case 'GET /api/moods':
        return this.reply(MOODS);
      case 'GET /api/activities':
        return this.reply(ACTIVITIES);
      case 'GET /api/media':
        return this.reply(MEDIA);
      case 'GET /api/media-groups':
        return this.reply(MEDIA_GROUPS);
      case 'GET /api/songs':
        return this.reply(SONGS);
      case 'GET /api/pictures':
        return this.reply(PICTURES);
      case 'GET /api/pictures/folder':
        return this.reply({ folder: 'D:\\Photos', count: PICTURES.length });
      case 'GET /api/settings':
        return this.reply(this.settings);
      case 'PATCH /api/settings':
        this.settings = { ...this.settings, ...(request.body as Partial<Settings>) };
        return this.reply(this.settings);
      case 'GET /api/settings/llm':
        return this.reply({ baseUrl: 'http://localhost:11434/v1', model: 'qwen3.5:4b', hasApiKey: false });
      case 'POST /api/ai/chat':
        return this.reply(CHAT_REPLY).pipe(delay(CHAT_DELAY_MS));
      case 'POST /api/ai/test-connection':
        return this.refuse(request, 'unavailable');
      default:
        return this.refuse(request, request.method === 'GET' ? 'unavailable' : 'readOnly');
    }
  }

  private reply(body: unknown): Observable<HttpEvent<unknown>> {
    return of(new HttpResponse({ body }));
  }

  private refuse(request: HttpRequest<unknown>, reason: 'readOnly' | 'unavailable'): Observable<never> {
    this.notifier.notify(reason);
    const status = reason === 'readOnly' ? HttpStatusCode.Forbidden : HttpStatusCode.NotImplemented;
    return throwError(() => new HttpErrorResponse({ status, url: request.url }));
  }
}

function searchEntries(params: HttpParams): Entry[] {
  const keyword = params.get('keyword')?.toLowerCase() ?? '';
  const activityIds = params.get('activities')?.split(',').map(Number) ?? [];
  return ENTRIES.filter(
    ({ note, activities }) =>
      (note ?? '').toLowerCase().includes(keyword) &&
      activityIds.every((id) => activities.some((activity) => activity.id === id)),
  );
}
