import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatTooltip } from '@angular/material/tooltip';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { ActivitiesPage } from './activities-page';

const GROUP = { id: 1, name: 'Hobbies' };
const RUNNING = { id: 1, name: 'Running', icon: 'run', archived: false, group: GROUP };
const HOMEWORK = { id: 2, name: 'Homework', icon: 'book', archived: true, group: GROUP };

describe('ActivitiesPage', () => {
  let fixture: ComponentFixture<ActivitiesPage>;
  let page: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslations()],
    });
    fixture = TestBed.createComponent(ActivitiesPage);
    page = fixture.nativeElement;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/moods').flush([]);
    http.expectOne('/api/activities?includeArchived=true').flush([RUNNING, HOMEWORK]);
    fixture.detectChanges();
  });

  const activities = () => [...page.querySelectorAll<HTMLElement>('app-activity')];

  const checkbox = () =>
    page.querySelector<HTMLInputElement>('app-activity-picker input[type=checkbox]')!;

  function click(element: HTMLElement): void {
    element.click();
    fixture.detectChanges();
  }

  it('shows the archived activities, with a badge, only while the checkbox is checked', () => {
    const badges = () => activities().map((el) => el.querySelector('.activity__archived') !== null);
    expect(badges()).toEqual([false]);

    click(checkbox());
    expect(badges()).toEqual([false, true]);

    click(checkbox());
    expect(badges()).toEqual([false]);
  });

  it('tells in the edit panel that the activity is archived', () => {
    click(checkbox());
    click(activities()[0]);
    expect(page.querySelector('.activity-edit')).not.toBeNull();
    expect(page.querySelector('.activity-edit__archived')).toBeNull();

    click(activities()[1]);
    const badge = fixture.debugElement.query(By.css('.activity-edit__archived'));
    expect(badge.injector.get(MatTooltip).message).toBe('Archived');
  });

  it('closes the edit panel of an archived activity when the checkbox is unchecked', () => {
    click(checkbox());
    click(activities()[1]);
    expect(page.querySelector('.activity-edit')).not.toBeNull();

    click(checkbox());
    expect(page.querySelector('.activity-edit')).toBeNull();
  });
});
