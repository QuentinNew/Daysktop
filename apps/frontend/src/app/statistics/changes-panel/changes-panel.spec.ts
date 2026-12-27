import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Entry } from '../../entries/entry.model';
import { provideTranslations } from '../../i18n/translations';
import { ChangesPanel } from './changes-panel';

const GROUP = { id: 1, name: 'Hobbies' };
const RUNNING = { id: 1, name: 'Running', icon: 'run', group: GROUP };
const SCHOOL = { id: 2, name: 'School', icon: 'book', group: GROUP };

function entry(day: string, activities: object[]) {
  return { localDate: `${day}T00:00:00.000Z`, activities } as Entry;
}

function render(entries: Entry[]): HTMLElement {
  TestBed.configureTestingModule({ providers: [provideTranslations()] });
  const fixture = TestBed.createComponent(ChangesPanel);
  fixture.componentRef.setInput('year', 2026);
  fixture.componentRef.setInput('entries', entries);
  fixture.componentRef.setInput('activities', [RUNNING, SCHOOL]);
  fixture.detectChanges();
  return fixture.nativeElement;
}

describe('ChangesPanel', () => {
  const texts = (panel: HTMLElement, selector: string) =>
    [...panel.querySelectorAll(selector)].map((el) => el.textContent!.trim());

  it('lists the activities logged more and less often than the year before', () => {
    const panel = render([entry('2025-10-01', [SCHOOL]), entry('2026-01-01', [RUNNING])]);
    expect(texts(panel, 'section h2')).toEqual(['More often', 'Less often']);
    expect(texts(panel, '.changes__counts')).toEqual(['0 → 1', '1 → 0']);
  });

  it('hides a list without activities', () => {
    const panel = render([entry('2025-10-01', [SCHOOL]), entry('2026-01-01', [])]);
    expect(texts(panel, 'section h2')).toEqual(['Less often']);
  });
});
