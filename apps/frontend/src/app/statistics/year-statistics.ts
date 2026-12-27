import { Entry, Mood } from '../entries/entry.model';
import { MOOD_GROUP_FACES } from '../entries/entry-view-model';
import { MoodCount } from '../ui/molecules/mood-counts/mood-counts';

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

/** Number of entries by activity id. */
export function countActivities(entries: Entry[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const { id } of entries.flatMap(({ activities }) => activities)) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}
