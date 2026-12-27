import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { EntrySearchPanel } from './entry-search-panel';

const HOBBIES = { id: 1, name: 'Hobbies' };
const SCHOOL = { id: 2, name: 'School' };
const RUNNING = { id: 1, name: 'Running', icon: 'run', archived: false, group: HOBBIES };
const HOMEWORK = { id: 2, name: 'Homework', icon: 'book', archived: true, group: SCHOOL };
const EXAM = { id: 3, name: 'Exam', icon: 'book', archived: true, group: SCHOOL };

describe('EntrySearchPanel', () => {
  let fixture: ComponentFixture<EntrySearchPanel>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslations()],
    });
  });

  function create(activities: object[], activityIds: number[] = []): void {
    fixture = TestBed.createComponent(EntrySearchPanel);
    fixture.componentRef.setInput('activityIds', activityIds);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/activities?includeArchived=true')
      .flush(activities);
    fixture.detectChanges();
  }

  const texts = (selector: string) =>
    [...fixture.nativeElement.querySelectorAll(selector)].map((el: HTMLElement) =>
      el.textContent!.trim(),
    );
  const names = () => texts('.activity__label');
  const checkbox = () =>
    fixture.nativeElement.querySelector('input[type=checkbox]') as HTMLInputElement;

  function click(element: HTMLElement): void {
    element.click();
    fixture.detectChanges();
  }

  it('shows the archived activities, without a badge, only while the checkbox is checked', () => {
    create([RUNNING, HOMEWORK, EXAM]);
    expect(checkbox().checked).toBe(false);
    expect(names()).toEqual(['Running', 'With image']);
    expect(texts('h2')).toEqual(['Hobbies', 'Other']);

    click(checkbox());
    expect(names()).toEqual(['Running', 'Homework', 'Exam', 'With image']);
    expect(fixture.nativeElement.querySelector('.activity__archived')).toBeNull();

    click(checkbox());
    expect(names()).toEqual(['Running', 'With image']);
  });

  it('deselects only the archived activities when unchecked', () => {
    create([RUNNING, HOMEWORK, EXAM], [1, 2]);
    expect(checkbox().checked).toBe(true);

    click(checkbox());
    expect(fixture.componentInstance.activityIds()).toEqual([1]);
  });

  it('stays checked when the last archived activity is deselected', () => {
    create([RUNNING, HOMEWORK, EXAM], [2]);

    click(fixture.nativeElement.querySelector('app-activity[aria-selected=true] button'));
    expect(fixture.componentInstance.activityIds()).toEqual([]);
    expect(checkbox().checked).toBe(true);
    expect(names()).toContain('Exam');
  });

  it('has no checkbox without archived activities', () => {
    create([RUNNING]);
    expect(checkbox()).toBeNull();
  });
});
