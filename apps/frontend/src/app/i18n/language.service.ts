import { Injectable, computed, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { SettingsService } from '../settings/settings.service';
import { Language } from './translations';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly settings = inject(SettingsService);
  private readonly translate = inject(TranslateService);

  readonly current = computed(() => this.translate.currentLang() as Language);

  /** Applies the saved language, or the browser's one when none is saved or the backend is unreachable. */
  load(): Observable<void> {
    return this.settings.load().pipe(
      map(({ language }) => language),
      catchError(() => of(null)),
      map((language) => this.apply(language ?? this.browserLanguage())),
    );
  }

  change(language: Language): Observable<unknown> {
    const previous = this.current();
    this.apply(language);
    return this.settings.update({ language }).pipe(
      catchError((error) => {
        this.apply(previous);
        return throwError(() => error);
      }),
    );
  }

  private apply(language: Language): void {
    this.translate.use(language);
    document.documentElement.lang = language;
  }

  private browserLanguage(): Language {
    return this.translate.getBrowserLang() === 'fr' ? 'fr' : 'en';
  }
}
