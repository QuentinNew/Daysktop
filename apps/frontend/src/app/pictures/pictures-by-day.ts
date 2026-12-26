import { Picture } from './picture.model';

/** Keyed by `yyyy-mm-dd`. */
export function groupPicturesByDay(pictures: Picture[]): Map<string, Picture[]> {
  const byDay = new Map<string, Picture[]>();
  for (const picture of pictures) {
    const day = picture.takenAt.slice(0, 10);
    byDay.set(day, [...(byDay.get(day) ?? []), picture]);
  }
  return byDay;
}
