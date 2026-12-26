import { Picture } from './picture.model';

/** Keyed by `yyyy-mm-dd`. */
export function groupPicturesByDay(pictures: Picture[]): Map<string, Picture[]> {
  const byDay = new Map<string, Picture[]>();
  for (const picture of pictures) {
    const day = picture.takenAt.slice(0, 10);
    const sameDay = byDay.get(day);
    if (sameDay) {
      sameDay.push(picture);
    } else {
      byDay.set(day, [picture]);
    }
  }
  return byDay;
}
