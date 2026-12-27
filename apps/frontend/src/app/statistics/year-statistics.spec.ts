import { describe, expect, it } from 'vitest';
import { Entry, Mood } from '../entries/entry.model';
import { Media, MediaType } from '../media/media.model';
import { Song } from '../songs/song.model';
import {
  bestAndWorstActivities,
  compareWithPreviousYear,
  countActivities,
  countMoods,
  entriesOfYear,
  entryYears,
  mediaOfYear,
  songsOfYear,
  weeklyMoods,
} from './year-statistics';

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

function repeat(count: number, ...args: Parameters<typeof entry>): Entry[] {
  return Array.from({ length: count }, () => entry(...args));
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

  it('finds the activities with the best and worst average moods, among those with enough entries', () => {
    const entries = [
      ...repeat(10, '2026-01-01', GOOD, [1]),
      ...repeat(11, '2026-01-01', GOOD, [2]),
      ...repeat(10, '2026-01-01', ARCHIVED, [3]),
      ...repeat(9, '2026-01-01', SAD, [4]),
    ];
    expect(bestAndWorstActivities(entries)).toEqual({ best: [2, 1], worst: [3] });
  });

  it('compares the activities over the part of the year covered by both years', () => {
    const entries = [
      entry('2025-02-01', GOOD, [1]),
      entry('2025-03-10', GOOD, [1, 2]),
      entry('2025-03-11', GOOD, [1]),
      entry('2026-01-31', GOOD, [3]),
      entry('2026-03-10', GOOD, [1, 3]),
    ];
    expect(compareWithPreviousYear(entries, 2026)).toEqual(
      new Map([
        [1, { previous: 2, current: 1 }],
        [2, { previous: 1, current: 0 }],
        [3, { previous: 0, current: 1 }],
      ]),
    );
  });

  it('averages the moods of each week, up to the last day of the year', () => {
    const weeks = weeklyMoods(
      [entry('2024-01-01', GOOD), entry('2024-01-07', SAD), entry('2024-01-15', SAD), entry('2024-12-31', ARCHIVED)],
      2024,
    );
    expect(weeks).toHaveLength(52);
    expect(weeks.slice(0, 3).map(({ level }) => level)).toEqual([3, null, 4]);
    expect(weeks[2]).toEqual({ from: new Date(2024, 0, 15), to: new Date(2024, 0, 21), level: 4 });
    expect(weeks[51]).toEqual({ from: new Date(2024, 11, 23), to: new Date(2024, 11, 31), level: 3 });
  });

  it('has nothing to compare without a common period in the year before', () => {
    expect(compareWithPreviousYear([entry('2024-01-01', GOOD), entry('2026-01-01', GOOD)], 2026)).toBeNull();
    expect(compareWithPreviousYear([entry('2025-10-01', GOOD), entry('2026-01-01', GOOD)], 2026)).toBeNull();
  });

  describe('media of the year', () => {
    const media = (id: number, name: string, type: MediaType, ...months: [number, number][]) =>
      ({ id, name, type, months: months.map(([year, month]) => ({ id: month, year, month, position: 0 })) }) as Media;
    const summary = (...args: Parameters<typeof mediaOfYear>) =>
      mediaOfYear(...args).map(({ name, media, months }) => [name, media.map(({ id }) => id), months]);

    const LIST = [
      media(1, 'Tetris', 'GAME', [2026, 1]),
      media(2, 'Persona 3', 'GAME', [2026, 1], [2026, 2]),
      media(3, 'Persona 5', 'GAME', [2026, 2], [2026, 3], [2025, 4]),
      media(4, 'Persona The Movie', 'SERIE', [2026, 5]),
      media(5, 'Portal', 'GAME', [2025, 1]),
    ];

    it('lists the ones of a type, the most played first', () => {
      expect(summary(LIST, [], 'GAME', 2026)).toEqual([
        ['Persona 3', [2], 2],
        ['Persona 5', [3], 2],
        ['Tetris', [1], 1],
      ]);
    });

    it('replaces the media of a group, counting the months they share once', () => {
      const groups = [{ id: 1, name: 'Persona', pattern: 'persona' }];
      expect(summary(LIST, groups, 'GAME', 2026)).toEqual([
        ['Persona', [2, 3], 3],
        ['Tetris', [1], 1],
      ]);
      expect(summary(LIST, groups, 'SERIE', 2026)).toEqual([['Persona', [4], 1]]);
    });

    it('counts a media in every group it matches, and leaves out the groups without media in the year', () => {
      const groups = [
        { id: 1, name: 'Persona', pattern: 'persona' },
        { id: 2, name: 'Third ones', pattern: '3$' },
        { id: 3, name: 'Valve', pattern: 'portal' },
      ];
      expect(summary(LIST, groups, 'GAME', 2026)).toEqual([
        ['Persona', [2, 3], 3],
        ['Third ones', [2], 2],
        ['Tetris', [1], 1],
      ]);
    });
  });

  it('lists the song of each month of the year, from January', () => {
    const song = (id: number, ...months: [number, number][]) =>
      ({ id, months: months.map(([year, month]) => ({ id: month, year, month })) }) as Song;
    const songs = [song(1, [2026, 3], [2025, 1]), song(2, [2026, 1], [2026, 12]), song(3, [2025, 2])];
    expect(songsOfYear(songs, 2026).map(({ song: { id }, month }) => [month, id])).toEqual([
      [1, 2],
      [3, 1],
      [12, 2],
    ]);
  });

  it('keeps the 5 best activities', () => {
    const entries = [
      ...[1, 2, 3, 4, 5, 6].flatMap((id) => repeat(20 - id, '2026-01-01', GOOD, [id])),
      ...repeat(10, '2026-01-01', SAD),
    ];
    expect(bestAndWorstActivities(entries)).toEqual({ best: [1, 2, 3, 4, 5], worst: [] });
  });

  it('has no best or worst activity when all the averages are the same', () => {
    const entries = repeat(10, '2026-01-01', GOOD, [1, 2]);
    expect(bestAndWorstActivities(entries)).toEqual({ best: [], worst: [] });
    expect(bestAndWorstActivities([])).toEqual({ best: [], worst: [] });
  });
});
