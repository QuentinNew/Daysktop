import { describe, expect, it } from 'vitest';
import { Entry, Mood } from '../entries/entry.model';
import { countActivities, countMoods, entriesOfYear, entryYears } from './year-statistics';

const GOOD: Mood = { id: 1, name: 'Good', icon: null, color: '#59d068', moodGroupId: 2 };
const SAD: Mood = { id: 2, name: 'Sad', icon: null, color: '#ffad62', moodGroupId: 4 };
const ARCHIVED: Mood = { id: 3, name: 'Archived', icon: null, color: null, moodGroupId: 3 };

function entry(localDate: string, mood: Mood | null, activityIds: number[] = []): Entry {
  return {
    id: 0,
    localDate: `${localDate}T00:00:00.000Z`,
    note: null,
    isFavorite: false,
    mood,
    activities: activityIds.map((id) => ({ id, name: '', icon: null })),
  };
}

describe('year statistics', () => {
  it('lists the years with entries, newest first', () => {
    const entries = [entry('2023-05-01', GOOD), entry('2026-01-01', GOOD), entry('2023-06-01', GOOD)];
    expect(entryYears(entries)).toEqual([2026, 2023]);
  });

  it('keeps the first and last day of the year only', () => {
    const entries = ['2024-12-31', '2025-01-01', '2025-12-31', '2026-01-01'].map((date) => entry(date, GOOD));
    expect(entriesOfYear(entries, 2025)).toEqual([entries[1], entries[2]]);
  });

  it('counts every entry of a day, and keeps the moods without entries', () => {
    const entries = [entry('2026-01-01', GOOD), entry('2026-01-01', GOOD), entry('2026-01-02', null)];
    expect(countMoods([GOOD, SAD], entries).map(({ name, count }) => [name, count])).toEqual([
      ['Good', 2],
      ['Sad', 0],
    ]);
  });

  it('adds the archived moods found in the entries, in the order of the moods', () => {
    const counts = countMoods([GOOD, SAD], [entry('2026-01-01', ARCHIVED)]);
    expect(counts.map(({ name, count }) => [name, count])).toEqual([
      ['Good', 0],
      ['Archived', 1],
      ['Sad', 0],
    ]);
  });

  it('counts the entries of each activity', () => {
    const entries = [entry('2026-01-01', GOOD, [1, 2]), entry('2026-01-01', GOOD, [1])];
    expect(countActivities(entries)).toEqual(new Map([[1, 2], [2, 1]]));
  });
});
