import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Language } from '../i18n/translations';

export interface Settings {
  language: Language | null;
  musicAutoplay: boolean;
  extendCalendarToPictures: boolean;
}

const SETTINGS_URL = '/api/settings';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly http = inject(HttpClient);

  musicAutoplay = true;
  extendCalendarToPictures = false;

  load(): Observable<Settings> {
    return this.http.get<Settings>(SETTINGS_URL).pipe(
      tap(({ musicAutoplay, extendCalendarToPictures }) => {
        this.musicAutoplay = musicAutoplay;
        this.extendCalendarToPictures = extendCalendarToPictures;
      }),
    );
  }

  update(settings: Partial<Settings>): Observable<Settings> {
    return this.http.patch<Settings>(SETTINGS_URL, settings);
  }

  saveMusicAutoplay(musicAutoplay: boolean): void {
    this.musicAutoplay = musicAutoplay;
    this.update({ musicAutoplay }).subscribe({ error: () => undefined });
  }

  saveExtendCalendarToPictures(extendCalendarToPictures: boolean): Observable<Settings> {
    return this.update({ extendCalendarToPictures }).pipe(
      tap(() => (this.extendCalendarToPictures = extendCalendarToPictures)),
    );
  }
}
