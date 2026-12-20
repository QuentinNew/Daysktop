import { describe, expect, it } from 'vitest';
import { groupEntryMonths } from './entry-months';

describe('groupEntryMonths', () => {
  it('returns no groups for no entries', () => {
    expect(groupEntryMonths([])).toEqual([]);
  });

  it('groups by year then month with the index of each month\'s first entry', () => {
    const dates = [
      new Date(2026, 2, 20),
      new Date(2026, 2, 3),
      new Date(2026, 0, 15),
      new Date(2025, 11, 31),
      new Date(2025, 11, 1),
    ];
    expect(groupEntryMonths(dates)).toEqual([
      {
        year: 2026,
        months: [
          { month: 2, firstIndex: 0 },
          { month: 0, firstIndex: 2 },
        ],
      },
      { year: 2025, months: [{ month: 11, firstIndex: 3 }] },
    ]);
  });

  it('skips years and months without entries', () => {
    const groups = groupEntryMonths([new Date(2026, 5, 1), new Date(2023, 1, 1)]);
    expect(groups.map((group) => group.year)).toEqual([2026, 2023]);
    expect(groups.map((group) => group.months.length)).toEqual([1, 1]);
  });
});
