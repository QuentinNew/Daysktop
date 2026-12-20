import { Provider } from '@angular/core';
import { TranslateLoader, TranslationObject, provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import en from './en.json';
import fr from './fr.json';

export type Language = 'en' | 'fr';

const TRANSLATIONS: Record<Language, TranslationObject> = { en, fr };

// Bundled with the app, so switching language never waits for a download.
class BundledTranslateLoader extends TranslateLoader {
  override getTranslation(language: string): Observable<TranslationObject> {
    return of(TRANSLATIONS[language as Language]);
  }
}

export function provideTranslations(): Provider[] {
  return provideTranslateService({ lang: 'en', loader: provideTranslateLoader(BundledTranslateLoader) });
}
