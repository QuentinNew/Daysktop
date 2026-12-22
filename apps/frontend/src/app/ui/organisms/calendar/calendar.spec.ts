import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { provideTranslations } from '../../../i18n/translations';
import { Calendar } from './calendar';

describe('Calendar selected day', () => {
  let fixture: ComponentFixture<Calendar>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideTranslations()] });
    fixture = TestBed.createComponent(Calendar);
    fixture.componentRef.setInput('date', new Date(2026, 7, 1));
    fixture.componentRef.setInput('earliest', new Date(2026, 6, 1));
    fixture.componentRef.setInput('latest', new Date(2026, 7, 1));
    fixture.componentRef.setInput('entries', [
      { date: new Date(2026, 6, 10), moodFace: 'happy', moodColor: 'green' },
      { date: new Date(2026, 7, 10), moodFace: 'happy', moodColor: 'green' },
      { date: new Date(2026, 7, 11), moodFace: 'sad', moodColor: 'red' },
    ]);
  });

  function selectedDays(selectedDate: Date | null): string[] {
    fixture.componentRef.setInput('selectedDate', selectedDate);
    fixture.detectChanges();
    return [...fixture.nativeElement.querySelectorAll('.calendar__cell:has(.selected)')].map((cell: HTMLElement) =>
      cell.textContent!.trim(),
    );
  }

  it('marks only the selected day', () => {
    expect(selectedDays(new Date(2026, 7, 10))).toEqual(['10']);
    expect(selectedDays(new Date(2026, 7, 11))).toEqual(['11']);
  });

  it('marks no day when the selected one is in another month', () => {
    expect(selectedDays(new Date(2026, 6, 10))).toEqual([]);
  });

  it('marks no day without a selection', () => {
    expect(selectedDays(null)).toEqual([]);
  });
});
