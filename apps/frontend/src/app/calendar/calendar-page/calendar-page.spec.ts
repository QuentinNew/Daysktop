import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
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

describe('CalendarPage selected entry', () => {
  beforeEach(() => vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }));
  afterEach(() => vi.unstubAllGlobals());

  it('marks the latest entry, then the clicked one', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslations()],
    });
    const fixture = TestBed.createComponent(CalendarPage);
    const page: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const mood = { id: 1, name: 'Good', icon: null, color: 'green', moodGroupId: 2 };
    TestBed.inject(HttpTestingController)
      .expectOne('/api/entries')
      .flush(
        ['2026-08-10', '2026-08-11'].map((localDate, id) => ({
          id, localDate, note: null, isFavorite: false, mood, activities: [],
        })),
      );
    fixture.detectChanges();
    const selectedDay = () => page.querySelector('.calendar__cell:has(.selected)')!.textContent!.trim();
    expect(selectedDay()).toBe('11');

    page.querySelector<HTMLButtonElement>('app-calendar .mood-button')!.click();
    fixture.detectChanges();
    expect(selectedDay()).toBe('10');
    expect(page.querySelectorAll('app-calendar .selected')).toHaveLength(1);
  });
});
