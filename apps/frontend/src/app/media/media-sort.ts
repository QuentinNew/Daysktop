import { Media } from './media.model';

export type MediaSortCriterion = 'name' | 'dateAdded' | 'lastMonth';

export interface MediaSort {
  criterion: MediaSortCriterion;
  direction: 'asc' | 'desc';
}

const FIRST_DIRECTION: Record<MediaSortCriterion, MediaSort['direction']> = {
  name: 'asc',
  dateAdded: 'desc',
  lastMonth: 'desc',
};

/** Cycles a criterion: first direction, reversed, then no sort. */
export function nextMediaSort(current: MediaSort | null, criterion: MediaSortCriterion): MediaSort | null {
  const first = FIRST_DIRECTION[criterion];
  if (current?.criterion !== criterion) {
    return { criterion, direction: first };
  }
  return current.direction === first ? { criterion, direction: first === 'asc' ? 'desc' : 'asc' } : null;
}

function lastMonth(media: Media): number {
  return Math.max(...media.months.map(({ year, month }) => year * 12 + month));
}

/** Media without any month stay last in both directions of the last month sort. */
export function sortMedia(media: Media[], sort: MediaSort | null): Media[] {
  if (!sort) {
    return media;
  }
  const sign = sort.direction === 'asc' ? 1 : -1;
  switch (sort.criterion) {
    case 'name':
      return [...media].sort((a, b) => sign * a.name.localeCompare(b.name, undefined, { numeric: true }));
    case 'dateAdded':
      return [...media].sort((a, b) => sign * (Date.parse(a.createdAt) - Date.parse(b.createdAt)));
    case 'lastMonth':
      return [
        ...media.filter((item) => item.months.length > 0).sort((a, b) => sign * (lastMonth(a) - lastMonth(b))),
        ...media.filter((item) => item.months.length === 0),
      ];
  }
}
