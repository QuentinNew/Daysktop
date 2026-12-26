import { CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MatDialog } from '@angular/material/dialog';
import { provideTranslations } from '../../i18n/translations';
import { SettingsService } from '../../settings/settings.service';
import { CalendarPage } from './calendar-page';

describe('CalendarPage chat', () => {
  let fixture: ComponentFixture<CalendarPage>;
  let http: HttpTestingController;
  let page: HTMLElement;

  beforeEach(() => {
    // Missing from jsdom.
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslations()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CalendarPage);
    page = fixture.nativeElement;
    fixture.detectChanges();
    [...page.querySelectorAll<HTMLButtonElement>('.tabs__tab')].at(-1)!.click();
    fixture.detectChanges();
  });

  afterEach(() => vi.unstubAllGlobals());

  function send(text: string): void {
    const input = page.querySelector<HTMLTextAreaElement>('.calendar-page__side-panel-chat-input-field')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
  }

  it('shows the reply and sends the conversation with the next message', () => {
    send('Hi');
    http.expectOne('/api/ai/chat').flush({ text: 'Hello', steps: [] });
    fixture.detectChanges();
    expect(page.querySelector('.ai-chat-message')!.textContent).toBe('Hello');
    expect(page.querySelector('.chat-message')!.textContent).toBe('Hi');

    send('Shorter');
    expect(http.expectOne('/api/ai/chat').request.body).toEqual({
      messages: [
        { role: 'user', content: 'Hi' },
        { role: 'assistant', content: 'Hello' },
        { role: 'user', content: 'Shorter' },
      ],
    });
  });

  it('shows the thoughts and tool calls when asked', () => {
    send('Hi');
    http.expectOne('/api/ai/chat').flush({
      text: 'Hello',
      steps: [
        { type: 'thought', text: 'Look it up' },
        { type: 'tool', name: 'get_entries', arguments: '{"from":"2026-10-01"}' },
      ],
    });
    fixture.detectChanges();
    const steps = page.querySelector('app-ai-chat-steps')!;
    expect(steps.textContent).not.toContain('Look it up');

    steps.querySelector('button')!.click();
    fixture.detectChanges();
    expect(steps.textContent).toContain('Look it up');
    expect(steps.textContent).toContain('get_entries');
    expect(steps.textContent).toContain('{"from":"2026-10-01"}');
  });

  it('does not send while a reply is pending', () => {
    send('Hi');
    send('Again');
    expect(http.match('/api/ai/chat')).toHaveLength(1);
  });

  it.each(['/clear', '/clear please'])('removes all messages with %s, even while a reply is pending', (command) => {
    send('Hi');
    http.expectOne('/api/ai/chat').flush({ text: 'Hello', steps: [] });
    send('Again');
    const pending = http.expectOne('/api/ai/chat');

    send(command);
    expect(pending.cancelled).toBe(true);
    expect(page.querySelectorAll('app-chat-message, app-ai-chat-message')).toHaveLength(0);

    send('New');
    expect(http.expectOne('/api/ai/chat').request.body).toEqual({ messages: [{ role: 'user', content: 'New' }] });
  });

  it.each([
    ['/clear', '/clear'],
    ['/clear please', '/clear'],
    ['/ clear', undefined],
    ['/clearly', undefined],
    ['Use /clear', undefined],
  ])('in "%s", highlights %s', (text, highlighted) => {
    const input = page.querySelector<HTMLTextAreaElement>('.calendar-page__side-panel-chat-input-field')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelector('.calendar-page__side-panel-chat-command')?.textContent).toBe(highlighted);
  });

  it('shows errors in the chat without sending them to the LLM', () => {
    send('Hi');
    http
      .expectOne('/api/ai/chat')
      .flush({ code: 'notConfigured', message: '' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(page.querySelector('[role=alert]')!.textContent).toContain('Set up the AI integration in Settings first.');

    send('Retry');
    expect(http.expectOne('/api/ai/chat').request.body.messages).toEqual([
      { role: 'user', content: 'Hi' },
      { role: 'user', content: 'Retry' },
    ]);
  });
});

describe('CalendarPage media order', () => {
  let fixture: ComponentFixture<CalendarPage>;
  let http: HttpTestingController;
  let page: HTMLElement;

  const now = new Date();
  const month = { year: now.getFullYear(), month: now.getMonth() + 1 };
  const media = (id: number, name: string, position: number) => ({
    id,
    name,
    picture: 'x.png',
    type: 'GAME',
    zoom: 1,
    focalX: 50,
    focalY: 50,
    createdAt: '',
    updatedAt: '',
    months: [{ id, ...month, position }],
  });
  const items = [media(1, 'A', 2), media(2, 'B', 0), media(3, 'C', 1)];

  beforeEach(() => {
    // Missing from jsdom.
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslations()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CalendarPage);
    page = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/media').flush(items);
    fixture.detectChanges();
  });

  afterEach(() => vi.unstubAllGlobals());

  const names = () => [...page.querySelectorAll<HTMLImageElement>('app-media-card img')].map(({ alt }) => alt);
  const dropList = () => fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList);

  function moveFirstToLast() {
    dropList().dropped.emit({ previousIndex: 0, currentIndex: 2 } as CdkDragDrop<unknown>);
    fixture.detectChanges();
    return http.expectOne(`/api/media/months/${month.year}/${month.month}`);
  }

  it('follows the positions of the month', () => {
    expect(names()).toEqual(['B', 'C', 'A']);
  });

  it('allows dragging in edit mode only', () => {
    expect(dropList().disabled).toBe(true);

    page.querySelector<HTMLButtonElement>('.calendar-page__side-panel-header button')!.click();
    fixture.detectChanges();
    expect(dropList().disabled).toBe(false);
  });

  it('shows and saves the new order on drop', () => {
    const request = moveFirstToLast();

    expect(names()).toEqual(['C', 'A', 'B']);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ mediaIds: [3, 1, 2] });
  });

  it('blocks dragging until the previous order is saved', () => {
    page.querySelector<HTMLButtonElement>('.calendar-page__side-panel-header button')!.click();
    const request = moveFirstToLast();
    expect(dropList().disabled).toBe(true);

    request.flush(null);
    fixture.detectChanges();
    expect(dropList().disabled).toBe(false);
  });

  it('keeps the media and later refreshes when reloading fails too', () => {
    moveFirstToLast().flush(null, { status: 500, statusText: 'Error' });
    http.expectOne('/api/media').flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(names()).toEqual(['B', 'C', 'A']);

    moveFirstToLast().flush(null, { status: 500, statusText: 'Error' });
    http.expectOne('/api/media').flush([items[0]]);
    fixture.detectChanges();
    expect(names()).toEqual(['A']);
  });

  it('puts the media back when saving fails', () => {
    moveFirstToLast().flush(null, { status: 403, statusText: 'Forbidden' });
    http.expectOne('/api/media').flush(items);
    fixture.detectChanges();

    expect(names()).toEqual(['B', 'C', 'A']);
  });
});

describe('CalendarPage day with several entries', () => {
  let fixture: ComponentFixture<CalendarPage>;
  let page: HTMLElement;

  const entry = (id: number, day: string, note: string, moodGroupId: number) => ({
    id,
    localDate: `2026-05-${day}T00:00:00.000Z`,
    note,
    isFavorite: false,
    mood: { id: moodGroupId, name: `Mood ${moodGroupId}`, icon: null, color: '#59d068', moodGroupId },
    activities: [],
  });

  beforeEach(() => {
    // Missing from jsdom.
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslations()],
    });
    fixture = TestBed.createComponent(CalendarPage);
    page = fixture.nativeElement;
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/entries')
      .flush([entry(3, '20', 'Single', 1), entry(1, '10', 'Morning', 2), entry(2, '10', 'Evening', 4)]);
    fixture.detectChanges();
  });

  afterEach(() => vi.unstubAllGlobals());

  const notes = () => [...page.querySelectorAll('.entry__note')].map((note) => note.textContent);
  const dayButtons = () => [...page.querySelectorAll<HTMLButtonElement>('.mood-button')];

  it('splits the emoji of the day by mood, earliest first', () => {
    const faces = dayButtons().map((button) => [...button.querySelectorAll('img')].map((img) => img.getAttribute('src')));

    expect(faces).toEqual([['moods/happy.svg', 'moods/sad.svg'], ['moods/very-happy.svg']]);
  });

  it('shows every entry of the pressed day', () => {
    expect(notes()).toEqual(['Single']);

    dayButtons()[0].click();
    fixture.detectChanges();

    expect(notes()).toEqual(['Morning', 'Evening']);
  });

  it('keeps showing every entry when only one matches the search', () => {
    fixture.componentInstance['searchKeyword'].set('evening');
    dayButtons()[0].click();
    fixture.detectChanges();

    expect(notes()).toEqual(['Morning', 'Evening']);
    expect(dayButtons().map((button) => !!button.closest('.calendar__cell--dimmed'))).toEqual([false, true]);
  });

  it('updates the scroll bar when the window is resized', () => {
    dayButtons()[0].click();
    fixture.detectChanges();
    const list = page.querySelector('.calendar-page__entry-list')!;
    let clientHeight = 100;
    Object.defineProperty(list, 'scrollHeight', { get: () => 300 });
    Object.defineProperty(list, 'clientHeight', { get: () => clientHeight });
    list.scrollTop = 100;
    list.dispatchEvent(new Event('scroll'));
    expect(fixture.componentInstance['entryListScrollProgress']()).toBe(0.5);

    clientHeight = 200;
    window.dispatchEvent(new Event('resize'));

    expect(fixture.componentInstance['entryListScrollProgress']()).toBe(1);
  });
});

describe('CalendarPage pictures', () => {
  let fixture: ComponentFixture<CalendarPage>;
  let page: HTMLElement;

  const picture = (id: number, takenAt: string) => ({ id, type: 'IMAGE', takenAt, name: `${id}.jpg`, folder: 'D:\\' });

  function open(extendCalendarToPictures = false): void {
    // Missing from jsdom.
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslations()],
    });
    TestBed.inject(SettingsService).extendCalendarToPictures = extendCalendarToPictures;
    fixture = TestBed.createComponent(CalendarPage);
    page = fixture.nativeElement;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/entries').flush([
      {
        id: 1,
        localDate: '2026-05-10T00:00:00.000Z',
        note: 'Note',
        isFavorite: false,
        mood: { id: 1, name: 'Mood', icon: null, color: '#59d068', moodGroupId: 1 },
        activities: [],
      },
    ]);
    http.expectOne('/api/pictures').flush([
      picture(1, '2026-03-02T10:00:00.000Z'),
      picture(2, '2026-05-10T00:05:00.000Z'),
      picture(3, '2026-05-10T23:55:00.000Z'),
      picture(4, '2026-05-12T12:00:00.000Z'),
    ]);
    fixture.detectChanges();
  }

  afterEach(() => vi.unstubAllGlobals());

  const sources = () => [...page.querySelectorAll('app-picture-grid img')].map((img) => img.getAttribute('src'));
  const daysWithIcon = () =>
    [...page.querySelectorAll('.calendar__pictures')].map((icon) => icon.closest('.calendar__cell')!.textContent!.trim());
  const month = () => page.querySelector('app-month-picker')!.textContent;

  function press(key: string): void {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    fixture.detectChanges();
  }

  it('marks the days with pictures and shows those of the day below its entry', () => {
    open();
    expect(daysWithIcon()).toEqual(['10', '12']);
    expect([...page.querySelectorAll('.calendar__pictures')].map((icon) => icon.getAttribute('src'))).toEqual([
      'pictures-stack.svg',
      'picture-single.svg',
    ]);
    expect(sources()).toEqual(['/api/pictures/2/file', '/api/pictures/3/file']);
    expect(page.querySelector('app-entry + app-picture-grid')).not.toBeNull();
    expect(page.querySelector('.picture-grid__date-tab')).toBeNull();
  });

  it('opens a day without entry, with its date', () => {
    open();
    page.querySelector<HTMLButtonElement>('.calendar__empty-mood--button')!.click();
    fixture.detectChanges();

    expect(page.querySelector('app-entry')).toBeNull();
    expect(page.querySelector('.picture-grid__date-tab')!.textContent).toContain('May 12, 2026');
    expect(sources()).toEqual(['/api/pictures/4/file']);
  });

  it('dims the days without entry during a search', () => {
    open();
    fixture.componentInstance['searchKeyword'].set('note');
    fixture.detectChanges();
    expect(page.querySelector('.calendar__empty-mood--button')!.closest('.calendar__cell--dimmed')).not.toBeNull();
  });

  it('keeps the days with pictures, even without entry, unless a keyword or an activity is searched too', () => {
    open();
    const undimmedDays = () =>
      [...page.querySelectorAll('.calendar__cell:not(.calendar__cell--dimmed) .calendar__day-number')].map((day) =>
        day.textContent!.trim(),
      );
    fixture.componentInstance['searchWithPictures'].set(true);
    fixture.detectChanges();
    expect(undimmedDays()).toEqual(['10', '12']);

    fixture.componentInstance['searchKeyword'].set('note');
    fixture.detectChanges();
    expect(undimmedDays()).toEqual(['10']);
  });

  it.each([
    [false, 'May 2026'],
    [true, 'April 2026'],
  ])('with the extended calendar set to %s, goes back to %s', (extended, expected) => {
    open(extended);
    press('ArrowLeft');
    expect(month()).toContain(expected);
  });

  it('keeps the month while a picture is open', () => {
    open(true);
    page.querySelector<HTMLButtonElement>('.picture-grid__item')!.click();
    press('ArrowLeft');
    expect(month()).toContain('May 2026');
    TestBed.inject(MatDialog).closeAll();
  });
});
