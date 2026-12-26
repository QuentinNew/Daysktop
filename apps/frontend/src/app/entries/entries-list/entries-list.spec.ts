import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { EntriesList } from './entries-list';

describe('EntriesList', () => {
  const entry = (id: number, day: string) => ({
    id,
    localDate: `2026-05-${day}T00:00:00.000Z`,
    note: `Note ${day}`,
    isFavorite: false,
    mood: null,
    activities: [],
  });
  const picture = { id: 1, type: 'IMAGE', takenAt: '2026-05-10T23:55:00.000Z', name: '1.jpg', folder: 'D:\\' };

  beforeEach(() => {
    // Missing from jsdom.
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.stubGlobal('scrollTo', () => undefined);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslations(),
        provideRouter([
          { path: 'search', component: EntriesList },
          { path: 'entries', component: EntriesList },
        ]),
      ],
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('keeps the entries of the days with pictures, until the filter is removed', async () => {
    const harness = await RouterTestingHarness.create('/search?pictures=true');
    const page = harness.routeNativeElement!;
    const http = TestBed.inject(HttpTestingController);
    const notes = () => [...page.querySelectorAll('.entry__note')].map((note) => note.textContent);
    http.expectOne('/api/entries').flush([entry(2, '12'), entry(1, '10')]);
    http.expectOne('/api/pictures').flush([picture]);
    harness.detectChanges();
    expect(notes()).toEqual(['Note 10']);

    const filter = page.querySelector('app-entry-search-panel app-activity')!;
    expect(filter.textContent).toContain('With image');
    expect(filter.getAttribute('aria-selected')).toBe('true');
    filter.querySelector('button')!.click();
    harness.detectChanges();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/search'));
    harness.detectChanges();
    expect(notes()).toEqual(['Note 12', 'Note 10']);
  });

  it.each(['/entries', '/search'])('shows the pictures of a day in its last entry while the checkbox is checked on %s', async (url) => {
    const harness = await RouterTestingHarness.create(url);
    const page = harness.routeNativeElement!;
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/entries').flush([entry(3, '12'), entry(2, '10'), entry(1, '10')]);
    harness.detectChanges();
    const entriesWithPictures = () =>
      [...page.querySelectorAll('app-entry')].map((el) => el.querySelector('app-picture-grid') !== null);
    const checkbox = page.querySelector<HTMLInputElement>('.show-pictures input')!;
    expect(entriesWithPictures()).toEqual([false, false, false]);

    checkbox.click();
    harness.detectChanges();
    http.expectOne('/api/pictures').flush([picture]);
    harness.detectChanges();
    expect(entriesWithPictures()).toEqual([false, false, true]);

    checkbox.click();
    harness.detectChanges();
    expect(entriesWithPictures()).toEqual([false, false, false]);
  });
});
