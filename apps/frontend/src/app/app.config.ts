import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient } from '@angular/common/http';
import { PreloadAllModules, provideRouter, TitleStrategy, withPreloading } from '@angular/router';
import { routes } from './app.routes';
import { LanguageService } from './i18n/language.service';
import { provideTranslations } from './i18n/translations';
import { PageTitleStrategy } from './page-title-strategy';
import { previewProviders } from './preview-providers';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideAnimationsAsync(),
    provideTranslations(),
    provideAppInitializer(() => inject(LanguageService).load()),
    { provide: TitleStrategy, useExisting: PageTitleStrategy },
    ...previewProviders,
  ]
};
