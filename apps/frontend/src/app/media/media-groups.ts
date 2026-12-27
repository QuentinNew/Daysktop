import { Media } from './media.model';
import { lastMonth } from './media-sort';

export interface MediaGroup {
  id: number;
  name: string;
  /** Regex: the media whose name matches it are the ones of the group. */
  pattern: string;
}

const MOSAIC_PICTURES = 4;

/** Null when the regex is empty or invalid. */
export function parsePattern(pattern: string): RegExp | null {
  if (!pattern.trim()) {
    return null;
  }
  try {
    return new RegExp(pattern, 'i');
  } catch {
    return null;
  }
}

export function mediaMatching(media: Media[], pattern: string): Media[] {
  const regex = parsePattern(pattern);
  return regex ? media.filter(({ name }) => regex.test(name)) : [];
}

/** A media is in every group it matches. */
export function groupMedia(
  media: Media[],
  groups: MediaGroup[],
): { grouped: { group: MediaGroup; media: Media[] }[]; ungrouped: Media[] } {
  const grouped = groups.map((group) => ({ group, media: mediaMatching(media, group.pattern) }));
  const inGroups = new Set(grouped.flatMap((group) => group.media));
  return { grouped, ungrouped: media.filter((item) => !inGroups.has(item)) };
}

/** The media with the latest months, whose pictures stand for the group. */
export function mosaicMedia(media: Media[]): Media[] {
  return [...media].sort((a, b) => (lastMonth(b) ?? 0) - (lastMonth(a) ?? 0)).slice(0, MOSAIC_PICTURES);
}
