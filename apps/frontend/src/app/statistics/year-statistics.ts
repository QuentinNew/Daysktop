import { Entry, Mood } from '../entries/entry.model';
import { MOOD_GROUP_FACES } from '../entries/entry-view-model';
import { MoodCount } from '../ui/molecules/mood-counts/mood-counts';

/** Below this number of entries, an average mood means little. */
const MIN_ENTRIES = 10;
const MOOD_ACTIVITIES = 5;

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
