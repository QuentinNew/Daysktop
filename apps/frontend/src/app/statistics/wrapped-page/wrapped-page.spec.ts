import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { Song } from '../../songs/song.model';
import { SongPlayback } from '../../songs/song-playback';
import { WrappedPage } from './wrapped-page';

const GOOD = { id: 1, name: 'Good', icon: null, color: '#59d068', moodGroupId: 2 };
const SAD = { id: 2, name: 'Sad', icon: null, color: '#ffad62', moodGroupId: 4 };
const GROUP = { id: 1, name: 'Hobbies' };
const RUNNING = { id: 1, name: 'Running', icon: 'run', archived: false, group: GROUP };
const SCHOOL = { id: 2, name: 'School', icon: 'book', archived: false, group: GROUP };
const EXAM = { id: 3, name: 'Exam', icon: 'book', archived: true, group: GROUP };

function entry(id: number, day: string, mood: object, activities: object[]) {
  return { id, localDate: `${day}T00:00:00.000Z`, note: null, isFavorite: false, mood, activities };
}

function fakePlayback() {
  const song = signal<Song | null>(null);
  return {
    song,
    loading: signal(false),
    playing: signal(false),
    currentTime: signal(0),
    duration: signal(0),
    load: vi.fn((loaded: Song) => song.set(loaded)),
    toggle: vi.fn(),
  };
}

function song(id: number, name: string, year: number, month: number) {
  return { id, name, source: 'Game', picture: `${id}.png`, zoom: 1, focalX: 50, focalY: 50, hasAudio: true, months: [{ year, month }] };
}

describe('WrappedPage', () => {
  let harness: RouterTestingHarness;
  let page: HTMLElement;
  let playback: ReturnType<typeof fakePlayback>;

  beforeEach(async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    playback = fakePlayback();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslations(),
        { provide: SongPlayback, useValue: playback },
        provideRouter([{ path: 'statistics/wrapped/:year', component: WrappedPage }]),
      ],
    });
    harness = await RouterTestingHarness.create('/statistics/wrapped/2026');
    page = harness.routeNativeElement!;
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/entries').flush([
      entry(4, '2026-02-01', GOOD, [RUNNING]),
      entry(2, '2026-01-31', GOOD, [RUNNING]),
      entry(3, '2026-01-31', SAD, [RUNNING]),
      entry(5, '2026-01-02', GOOD, []),
      entry(1, '2023-06-15', SAD, [SCHOOL, EXAM]),
    ]);
    http.expectOne('/api/moods').flush([GOOD, SAD]);
    http.expectOne('/api/activities?includeArchived=true').flush([RUNNING, SCHOOL, EXAM]);
    http.expectOne('/api/media').flush([
      { id: 1, name: 'Tetris', picture: 'tetris.png', type: 'GAME', months: [{ year: 2026, month: 1 }, { year: 2026, month: 2 }] },
      { id: 2, name: 'Portal', picture: 'portal.png', type: 'GAME', months: [{ year: 2023, month: 6 }] },
      { id: 3, name: 'Persona 3', picture: 'p3.png', type: 'GAME', months: [{ year: 2026, month: 1 }, { year: 2026, month: 2 }] },
      { id: 4, name: 'Persona 5', picture: 'p5.png', type: 'GAME', months: [{ year: 2026, month: 3 }] },
    ]);
    http.expectOne('/api/media-groups').flush([{ id: 1, name: 'Atlus', pattern: 'persona' }]);
    http.expectOne('/api/songs').flush([song(1, 'Curse', 2026, 3), song(2, 'Apex', 2026, 2), song(3, 'VOID', 2024, 6)]);
    harness.detectChanges();
  });

  const texts = (selector: string) => [...page.querySelectorAll(selector)].map((el) => el.textContent!.trim());

  it('shows the moods of each day and their counts', () => {
    expect(page.querySelectorAll('.year-moods__day')).toHaveLength(3);
    const row = page.querySelectorAll('.year-moods tbody tr')[30];
    expect(row.querySelector('.year-moods__day')!.getAttribute('aria-label')).toBe('Good, Sad');
    expect(texts('.mood-count')).toEqual(['3', '1']);
  });

  it('lists the activities of the year only', () => {
    expect(texts('.activity__label')).toEqual(['Running']);
  });

  it('counts the selected activity and dims the days without it, until it is clicked again', () => {
    const dimmed = () => page.querySelectorAll('.year-moods__day--dimmed').length;
    expect(dimmed()).toBe(0);

    page.querySelector<HTMLElement>('app-activity')!.click();
    harness.detectChanges();
    expect(page.querySelector('.activity-count strong')!.textContent!.trim()).toBe('3 times');
    expect(dimmed()).toBe(1);

    page.querySelector<HTMLElement>('app-activity')!.click();
    harness.detectChanges();
    expect(page.querySelector('.activity-count strong')).toBeNull();
    expect(dimmed()).toBe(0);
  });

  it('shows the archived activities of the year only while the checkbox is checked', async () => {
    const checkbox = () => page.querySelector<HTMLInputElement>('app-activity-picker input[type=checkbox]');
    const click = (element: HTMLElement) => {
      element.click();
      harness.detectChanges();
    };
    expect(checkbox()).toBeNull();

    await harness.navigateByUrl('/statistics/wrapped/2023');
    expect(texts('.activity__label')).toEqual(['School']);

    click(checkbox()!);
    expect(texts('.activity__label')).toEqual(['School', 'Exam']);
    click(page.querySelectorAll<HTMLElement>('app-activity')[1]);
    expect(page.querySelector('.activity-count strong')).not.toBeNull();

    click(checkbox()!);
    expect(texts('.activity__label')).toEqual(['School']);
    expect(page.querySelector('.activity-count strong')).toBeNull();

    click(page.querySelectorAll<HTMLElement>('.tabs__tab')[2]);
    expect(texts('.top-activities li')).toEqual(['School1', 'Exam1']);
  });

  it('shows no highlights without enough entries', () => {
    expect(page.querySelector('.highlights')).toBeNull();
  });

  it('previews all the entries of a day while the mouse stays on its circle', async () => {
    const moods = () => [...document.querySelectorAll('.entry-preview .entry__mood-name')].map((el) => el.textContent);
    const circle = page.querySelectorAll('.year-moods tbody tr')[30].querySelector('.year-moods__day')!;

    circle.dispatchEvent(new MouseEvent('mouseenter'));
    harness.detectChanges();
    expect(moods()).toEqual([]);
    await new Promise((resolve) => setTimeout(resolve, 350));
    harness.detectChanges();
    expect(moods()).toEqual(['Good', 'Sad']);

    circle.dispatchEvent(new MouseEvent('mouseleave'));
    harness.detectChanges();
    expect(moods()).toEqual([]);
  });

  it('closes the preview when the selected activity dims its day', async () => {
    page.querySelectorAll('.year-moods tbody tr')[1].querySelector('.year-moods__day')!.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 350));
    harness.detectChanges();
    expect(document.querySelector('.entry-preview')).not.toBeNull();

    page.querySelector<HTMLElement>('app-activity')!.click();
    harness.detectChanges();
    expect(document.querySelector('.entry-preview')).toBeNull();
  });

  it('previews the days with the keyboard, from a single tab stop', async () => {
    document.body.append(harness.fixture.nativeElement);
    const stops = page.querySelectorAll<HTMLElement>('.year-moods__day[tabindex="0"]');
    expect([...stops].map((el) => el.dataset['day'])).toEqual(['2026-01-02']);

    stops[0].focus();
    stops[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect((document.activeElement as HTMLElement).dataset['day']).toBe('2026-01-31');
    await new Promise((resolve) => setTimeout(resolve, 350));
    harness.detectChanges();
    expect(document.querySelectorAll('.entry-preview app-entry')).toHaveLength(2);

    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    harness.detectChanges();
    expect(document.querySelector('.entry-preview')).toBeNull();
  });

  it('does not preview the days without the selected activity', async () => {
    page.querySelector<HTMLElement>('app-activity')!.click();
    harness.detectChanges();
    page.querySelector('.year-moods__day--dimmed')!.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 350));
    harness.detectChanges();
    expect(document.querySelector('.entry-preview')).toBeNull();
  });

  it('shows the games of the year, a group in place of its games', () => {
    page.querySelectorAll<HTMLElement>('.tabs__tab')[1].click();
    harness.detectChanges();
    expect(page.querySelector('app-year-moods')).toBeNull();
    expect(texts('.media-panel__item')).toEqual(['Atlus3 months', 'Tetris2 months']);
    expect([...page.querySelectorAll('.media-panel__item img')].map((img) => img.getAttribute('src'))).toEqual(['p5.png', 'p3.png', 'tetris.png']);
  });

  it('plays the songs of the year only when asked', () => {
    page.querySelectorAll<HTMLElement>('.tabs__tab')[1].click();
    harness.detectChanges();
    expect(texts('.songs__name')).toEqual(['Apex', 'Curse']);
    expect(texts('.music-player__name')).toEqual(['Apex']);
    expect(page.querySelector('.music-player__options')).toBeNull();
    expect(playback.load).not.toHaveBeenCalled();

    const curse = page.querySelectorAll<HTMLElement>('.songs__row')[1];
    curse.click();
    harness.detectChanges();
    expect(playback.load.mock.calls.map(([{ id }]) => id)).toEqual([1]);
    expect(playback.toggle).not.toHaveBeenCalled();
    expect(texts('.music-player__name')).toEqual(['Curse']);

    playback.playing.set(true);
    playback.loading.set(true);
    harness.detectChanges();
    expect(curse.getAttribute('aria-pressed')).toBe('false');
    playback.loading.set(false);
    harness.detectChanges();
    expect(curse.getAttribute('aria-pressed')).toBe('true');

    curse.click();
    expect(playback.load).toHaveBeenCalledTimes(1);
    expect(playback.toggle).toHaveBeenCalledTimes(1);
  });

  it('shows the most logged activities, and nothing to compare with after a year without entries', () => {
    page.querySelectorAll<HTMLElement>('.tabs__tab')[2].click();
    harness.detectChanges();
    expect(texts('.top-activities li')).toEqual(['Running3']);
    expect(texts('.changes')).toEqual(['There is nothing to compare with in 2025.']);
  });

  it('draws the mood of each week, cut where there are no entries', () => {
    expect(page.querySelector('.mood-graph path')!.getAttribute('d')!.match(/M/g)).toHaveLength(2);
    expect(texts('.mood-graph__table td')).toEqual(['4.0 / 5', '3.3 / 5']);

    const plot = page.querySelector('.mood-graph__plot')!;
    plot.dispatchEvent(new FocusEvent('focus'));
    harness.detectChanges();
    expect(texts('.mood-graph__tooltip strong')).toEqual(['4.0 / 5']);
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    harness.detectChanges();
    expect(texts('.mood-graph__tooltip strong')).toEqual(['3.3 / 5']);
  });

  it('links to the closest years with entries', async () => {
    expect(texts('.years a')).toEqual(['2023']);

    await harness.navigateByUrl('/statistics/wrapped/2023');
    expect(texts('.years a')).toEqual(['2026']);
    expect(texts('.mood-count')).toEqual(['0', '1']);
    expect(texts('.activity__label')).toEqual(['School']);
  });
});
