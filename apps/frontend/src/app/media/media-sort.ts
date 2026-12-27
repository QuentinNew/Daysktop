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

export function nextMediaSort(current: MediaSort | null, criterion: MediaSortCriterion): MediaSort | null {
  const first = FIRST_DIRECTION[criterion];
  if (current?.criterion !== criterion) {
    return { criterion, direction: first };
  }
  return current.direction === first ? { criterion, direction: first === 'asc' ? 'desc' : 'asc' } : null;
}

export type SortableMedia = Pick<Media, 'name' | 'months'> & { createdAt: string | null };

export function lastMonth({ months }: SortableMedia): number | null {
  return months.length > 0 ? Math.max(...months.map(({ year, month }) => year * 12 + month)) : null;
}

/** The media without a date or month come last in both directions. */
export function sortMedia<T extends SortableMedia>(media: T[], sort: MediaSort | null): T[] {
  if (!sort) {
    return media;
  }
  const sign = sort.direction === 'asc' ? 1 : -1;
  if (sort.criterion === 'name') {
    return [...media].sort((a, b) => sign * a.name.localeCompare(b.name, undefined, { numeric: true }));
  }
  const valueOf = (item: T) =>
    sort.criterion === 'lastMonth' ? lastMonth(item) : item.createdAt && Date.parse(item.createdAt);
  return [
    ...media.filter((item) => valueOf(item) !== null).sort((a, b) => sign * (Number(valueOf(a)) - Number(valueOf(b)))),
    ...media.filter((item) => valueOf(item) === null),
  ];
}
