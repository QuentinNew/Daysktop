import { HttpBackend, HttpClient, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Entry } from '../app/entries/entry.model';
import { provideTranslations } from '../app/i18n/translations';
import { Picture } from '../app/pictures/picture.model';
import { pictureFileUrl } from './picture-file-url';
import { PreviewBackend } from './preview-backend';

describe('PreviewBackend', () => {
  let http: HttpClient;
  const fetchSpy = vi.spyOn(globalThis, 'fetch');

  beforeEach(() => {
    fetchSpy.mockClear();
    // Not implemented by jsdom.
    HTMLElement.prototype.showPopover = vi.fn();
    HTMLElement.prototype.hidePopover = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideTranslations(),
        { provide: HttpBackend, useClass: PreviewBackend },
      ],
    });
    http = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    const calls = fetchSpy.mock.calls.map(([url]) => String(url));
    expect(calls.filter((url) => url.includes('/api/'))).toEqual([]);
  });

  const notification = async () => {
    await TestBed.tick();
    return document.querySelector('app-preview-notification')?.textContent;
  };

  it('serves the latest day first and each day from its earliest entry', async () => {
    const entries = await firstValueFrom(http.get<Entry[]>('/api/entries'));
    const dates = entries.map(({ localDate }) => localDate);

    expect(dates).toEqual([...dates].sort().reverse());
    expect(dates.slice(0, 3).map((date) => date.slice(0, 10))).toEqual([
      '2027-01-23',
      '2027-01-23',
      '2027-01-22',
    ]);
    const ids = entries.slice(0, 2).map(({ id }) => id);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
  });

  it('searches by keyword and activities', async () => {
    const all = await firstValueFrom(http.get<Entry[]>('/api/entries'));
    const theatre = all.flatMap(({ activities }) => activities).find(({ name }) => name === 'Theatre')!;
    const found = await firstValueFrom(
      http.get<Entry[]>('/api/entries', { params: { keyword: 'CYRANO', activities: theatre.id } }),
    );

    expect(found.map(({ localDate }) => localDate.slice(0, 10))).toEqual(['2026-11-14']);
  });

  it('draws every picture', async () => {
    const pictures = await firstValueFrom(http.get<Picture[]>('/api/pictures'));

    expect(new Set(pictures.map(pictureFileUrl)).size).toBe(pictures.length);
  });

  it('refuses modifications with a notification', async () => {
    await expect(firstValueFrom(http.delete('/api/media/1'))).rejects.toMatchObject({ status: 403 });
    expect(await notification()).toContain('No modification can be done in preview mode');
  });

  it('reports what the preview does not serve', async () => {
    await expect(firstValueFrom(http.get('/api/export'))).rejects.toMatchObject({ status: 501 });
    expect(await notification()).toContain('Not available in preview mode');
  });

  it('keeps the language until reload', async () => {
    await firstValueFrom(http.patch('/api/settings', { language: 'fr' }));

    expect(await firstValueFrom(http.get('/api/settings'))).toMatchObject({ language: 'fr', musicAutoplay: true });
  });
});
