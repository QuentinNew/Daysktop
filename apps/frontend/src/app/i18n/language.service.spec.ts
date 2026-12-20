import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageService } from './language.service';
import { provideTranslations } from './translations';

describe('LanguageService', () => {
  let service: LanguageService;
  let translate: TranslateService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslations()],
    });
    service = TestBed.inject(LanguageService);
    translate = TestBed.inject(TranslateService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('applies the saved language over the browser one', () => {
    vi.spyOn(translate, 'getBrowserLang').mockReturnValue('en');
    service.load().subscribe();
    http.expectOne('/api/settings').flush({ language: 'fr' });
    expect(service.current()).toBe('fr');
    expect(translate.instant('common.save')).toBe('Enregistrer');
    expect(document.documentElement.lang).toBe('fr');
  });

  it.each([
    ['fr', 'fr'],
    ['en', 'en'],
    ['de', 'en'],
  ])('with a "%s" browser and no saved language, uses "%s"', (browser, expected) => {
    vi.spyOn(translate, 'getBrowserLang').mockReturnValue(browser);
    service.load().subscribe();
    http.expectOne('/api/settings').flush({ language: null });
    expect(service.current()).toBe(expected);
  });

  it('follows the browser when the backend is unreachable', () => {
    vi.spyOn(translate, 'getBrowserLang').mockReturnValue('fr');
    service.load().subscribe();
    http.expectOne('/api/settings').flush(null, { status: 502, statusText: 'Bad Gateway' });
    expect(service.current()).toBe('fr');
  });

  it('switches before the save completes', () => {
    service.change('fr').subscribe();
    expect(service.current()).toBe('fr');
    const request = http.expectOne('/api/settings');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ language: 'fr' });
    request.flush({ language: 'fr' });
    expect(service.current()).toBe('fr');
  });

  it('goes back to the previous language when the save fails', () => {
    const onError = vi.fn();
    service.change('fr').subscribe({ error: onError });
    http.expectOne('/api/settings').flush(null, { status: 500, statusText: 'Server Error' });
    expect(onError).toHaveBeenCalled();
    expect(service.current()).toBe('en');
  });
});
