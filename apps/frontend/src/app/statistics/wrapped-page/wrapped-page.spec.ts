import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { WrappedPage } from './wrapped-page';

const GOOD = { id: 1, name: 'Good', icon: null, color: '#59d068', moodGroupId: 2 };
const SAD = { id: 2, name: 'Sad', icon: null, color: '#ffad62', moodGroupId: 4 };
const GROUP = { id: 1, name: 'Hobbies' };
const RUNNING = { id: 1, name: 'Running', icon: 'run', group: GROUP };
const SCHOOL = { id: 2, name: 'School', icon: 'book', group: GROUP };

function entry(id: number, day: string, mood: object, activities: object[]) {
  return { id, localDate: `${day}T00:00:00.000Z`, note: null, isFavorite: false, mood, activities };
}

describe('WrappedPage', () => {
  let harness: RouterTestingHarness;
  let page: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslations(),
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
      entry(1, '2023-06-15', SAD, [SCHOOL]),
    ]);
    http.expectOne('/api/moods').flush([GOOD, SAD]);
    http.expectOne('/api/activities?includeArchived=true').flush([RUNNING, SCHOOL]);
    http.expectOne('/api/media').flush([
      { id: 1, name: 'Tetris', picture: 'tetris.png', type: 'GAME', months: [{ year: 2026, month: 1 }, { year: 2026, month: 2 }] },
      { id: 2, name: 'Portal', picture: 'portal.png', type: 'GAME', months: [{ year: 2023, month: 6 }] },
    ]);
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

  it('does not preview the days without the selected activity', async () => {
    page.querySelector<HTMLElement>('app-activity')!.click();
    harness.detectChanges();
    page.querySelector('.year-moods__day--dimmed')!.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 350));
    harness.detectChanges();
    expect(document.querySelector('.entry-preview')).toBeNull();
  });

  it('shows the games of the year', () => {
    page.querySelectorAll<HTMLElement>('.tabs__tab')[1].click();
    harness.detectChanges();
    expect(page.querySelector('app-year-moods')).toBeNull();
    expect(texts('.media-panel__item')).toEqual(['Tetris2 months']);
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
  });

  it('links to the closest years with entries', async () => {
    expect(texts('.years a')).toEqual(['2023']);

    await harness.navigateByUrl('/statistics/wrapped/2023');
    expect(texts('.years a')).toEqual(['2026']);
    expect(texts('.mood-count')).toEqual(['0', '1']);
    expect(texts('.activity__label')).toEqual(['School']);
  });
});
