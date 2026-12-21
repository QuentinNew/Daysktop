import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Entry } from '../../../entries/entry.model';
import { provideTranslations } from '../../../i18n/translations';
import { AiChatMessage } from './ai-chat-message';

const ENTRY: Entry = { id: 12, localDate: '2026-10-11', note: null, isFavorite: false, mood: null, activities: [] };

describe('AiChatMessage', () => {
  let fixture: ComponentFixture<AiChatMessage>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslations()] });
    fixture = TestBed.createComponent(AiChatMessage);
    fixture.componentRef.setInput('entries', [ENTRY]);
  });

  function render(text: string): HTMLElement {
    fixture.componentRef.setInput('text', text);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('renders headings, emphasis, lists and code', () => {
    const element = render('## Week\n\nA **great** *week*:\n\n1. Sport\n2. `code`\n   - nested');
    expect(element.querySelector('[role=heading]')!.textContent!.trim()).toBe('Week');
    expect(element.querySelector('strong')!.textContent).toBe('great');
    expect(element.querySelector('em')!.textContent).toBe('week');
    expect(element.querySelectorAll('ol > li')).toHaveLength(2);
    expect(element.querySelector('ol ul > li')!.textContent).toBe('nested');
    expect(element.querySelector('code')!.textContent).toBe('code');
  });

  it('renders tables', () => {
    const element = render('| Day | Mood |\n|---|---|\n| <entry id=12 /> | **Good** |');
    expect(element.querySelectorAll('th')).toHaveLength(2);
    expect(element.querySelector('td app-entry-pill')).not.toBeNull();
    expect(element.querySelector('td strong')!.textContent).toBe('Good');
  });

  it.each([
    'On <entry id=12 />.',
    '- <entry id=12 />: sport',
    '**<entry id=12 />**',
    '`<entry id=12 />`',
    '<entry id=12 />\n- sport',
  ])('shows the entry pill in %j', (text) => {
    const element = render(text);
    expect(element.querySelectorAll('app-entry-pill')).toHaveLength(1);
    expect(element.textContent).not.toMatch(/entry id|[\uE000\uE001]/);
  });

  it('keeps the list that follows an entry alone on its line', () => {
    expect(render('<entry id=12 />\n- sport').querySelectorAll('li')).toHaveLength(1);
  });

  it('drops unknown entries', () => {
    expect(render('On <entry id=99 />!').textContent).toBe('On !');
  });

  it('never runs HTML, loads images or follows script links', () => {
    const element = render('<b onclick="x()">hi</b> ![pic](https://example.com/a.png) [link](javascript:alert)');
    expect(element.querySelector('b, img')).toBeNull();
    expect(element.querySelector('a')!.getAttribute('href')).toBe('unsafe:javascript:alert');
  });
});
