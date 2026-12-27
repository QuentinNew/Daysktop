import { Entry, Mood } from '../entries/entry.model';
import { MOOD_GROUP_FACES, parseLocalDate } from '../entries/entry-view-model';
import { Media, MediaType } from '../media/media.model';
import { MoodCount } from '../ui/molecules/mood-counts/mood-counts';
import { MoodGraphPoint } from '../ui/organisms/mood-graph/mood-graph';

export interface YearMedia {
  media: Media;
  /** Number of months of the year it is assigned to. */
  months: number;
}

/** Below this number of entries, an average mood means little. */
const MIN_ENTRIES = 10;
const MOOD_ACTIVITIES = 5;
const WEEKS = 52;
const DAY_MS = 24 * 60 * 60 * 1000;

function yearOf(entry: Entry): number {
  return Number(entry.localDate.slice(0, 4));
}

export function entriesOfYear(entries: Entry[], year: number): Entry[] {
  return entries.filter((entry) => yearOf(entry) === year);
}

/** Years with entries, newest first. */
export function entryYears(entries: Entry[]): number[] {
  return [...new Set(entries.map(yearOf))].sort((a, b) => b - a);
}

/** Counts every given mood, plus the ones only found in the entries: the archived moods. */
export function countMoods(moods: Mood[], entries: Entry[]): MoodCount[] {
  const entryMoods = entries.flatMap(({ mood }) => mood ?? []);
  const allMoods = new Map([...moods, ...entryMoods].map((mood) => [mood.id, mood]));

  return [...allMoods.values()]
    .sort((a, b) => a.moodGroupId - b.moodGroupId)
    .map(({ id, name, color, moodGroupId }) => ({
      id,
      name,
      face: MOOD_GROUP_FACES[moodGroupId],
      color: color ?? 'var(--mat-sys-primary)',
      count: entryMoods.filter((mood) => mood.id === id).length,
    }));
}

/** Average mood group, from 1 for the best moods to 5 for the worst, or null without enough entries. */
function averageMoodGroup(entries: Entry[]): number | null {
  const groups = entries.flatMap(({ mood }) => mood?.moodGroupId ?? []);
  return groups.length < MIN_ENTRIES ? null : groups.reduce((sum, group) => sum + group) / groups.length;
}

/** Average mood of each week of the year, counted from January 1. The last one has the 1 or 2 days left. */
export function weeklyMoods(entries: Entry[], year: number): MoodGraphPoint[] {
  const groups: number[][] = Array.from({ length: WEEKS }, () => []);
  for (const { localDate, mood } of entriesOfYear(entries, year)) {
    if (mood) {
      const day = Math.round((parseLocalDate(localDate).getTime() - new Date(year, 0, 1).getTime()) / DAY_MS);
      groups[Math.min(Math.floor(day / 7), WEEKS - 1)].push(mood.moodGroupId);
    }
  }
  return groups.map((week, i) => ({
    from: new Date(year, 0, 1 + i * 7),
    to: i === WEEKS - 1 ? new Date(year, 11, 31) : new Date(year, 0, 7 + i * 7),
    level: week.length > 0 ? week.reduce((sum, group) => sum + group) / week.length : null,
  }));
}

/** Month with the best average mood, from 1 to 12. */
export function bestMonth(entries: Entry[]): number | null {
  const months = Array.from({ length: 12 }, (_, i) => i + 1).flatMap((month) => {
    const average = averageMoodGroup(entries.filter(({ localDate }) => Number(localDate.slice(5, 7)) === month));
    return average === null ? [] : { month, average };
  });
  return months.sort((a, b) => a.average - b.average)[0]?.month ?? null;
}

/**
 * Ids of the activities whose average mood is the furthest above and below the one of all the entries.
 * The most logged ones come first in a tie.
 */
export function bestAndWorstActivities(entries: Entry[]): { best: number[]; worst: number[] } {
  const overall = averageMoodGroup(entries);
  if (overall === null) {
    return { best: [], worst: [] };
  }
  const activities = [...countActivities(entries)]
    .sort(([, a], [, b]) => b - a)
    .flatMap(([id]) => {
      const average = averageMoodGroup(entries.filter((entry) => entry.activities.some((activity) => activity.id === id)));
      return average === null ? [] : { id, average };
    });
  const best = activities.filter(({ average }) => average < overall).sort((a, b) => a.average - b.average);
  const worst = activities.filter(({ average }) => average > overall).sort((a, b) => b.average - a.average);
  return {
    best: best.slice(0, MOOD_ACTIVITIES).map(({ id }) => id),
    worst: worst.slice(0, MOOD_ACTIVITIES).map(({ id }) => id),
  };
}

/** Number of entries by activity id. */
export function countActivities(entries: Entry[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const { id } of entries.flatMap(({ activities }) => activities)) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/** Media assigned to the most months of the year first. */
export function mediaOfYear(media: Media[], type: MediaType, year: number): YearMedia[] {
  return media
    .filter((item) => item.type === type)
    .map((item) => ({ media: item, months: item.months.filter((month) => month.year === year).length }))
    .filter(({ months }) => months > 0)
    .sort((a, b) => b.months - a.months);
}

/**
 * Compares the number of entries by activity id with the year before, over the part of the year covered by both:
 * the first year may start late, and the last one is not over. Null when there is none.
 */
export function compareWithPreviousYear(
  entries: Entry[],
  year: number,
): Map<number, { previous: number; current: number }> | null {
  const dayOf = ({ localDate }: Entry) => localDate.slice(5, 10);
  const previousEntries = entriesOfYear(entries, year - 1);
  const currentEntries = entriesOfYear(entries, year);
  const from = previousEntries.map(dayOf).sort()[0];
  const to = currentEntries.map(dayOf).sort().at(-1);
  if (!from || !to || from > to) {
    return null;
  }

  const inPeriod = (entry: Entry) => dayOf(entry) >= from && dayOf(entry) <= to;
  const previous = countActivities(previousEntries.filter(inPeriod));
  const current = countActivities(currentEntries.filter(inPeriod));
  const ids = new Set([...previous.keys(), ...current.keys()]);
  return new Map([...ids].map((id) => [id, { previous: previous.get(id) ?? 0, current: current.get(id) ?? 0 }]));
}
