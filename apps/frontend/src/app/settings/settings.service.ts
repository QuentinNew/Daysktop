import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Language } from '../i18n/translations';

export interface Settings {
  language: Language | null;
  musicAutoplay: boolean;
}

const SETTINGS_URL = '/api/settings';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly http = inject(HttpClient);

  musicAutoplay = true;

  load(): Observable<Settings> {
    return this.http
      .get<Settings>(SETTINGS_URL)
      .pipe(tap(({ musicAutoplay }) => (this.musicAutoplay = musicAutoplay)));
  }

  update(settings: Partial<Settings>): Observable<Settings> {
    return this.http.patch<Settings>(SETTINGS_URL, settings);
  }

  saveMusicAutoplay(musicAutoplay: boolean): void {
    this.musicAutoplay = musicAutoplay;
    this.update({ musicAutoplay }).subscribe({ error: () => undefined });
  }
}
