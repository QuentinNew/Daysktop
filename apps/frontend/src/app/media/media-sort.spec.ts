import { describe, expect, it } from 'vitest';
import { Media } from './media.model';
import { MediaSort, nextMediaSort, sortMedia } from './media-sort';

function media(name: string, createdAt: string, months: [number, number][]): Media {
  return {
    id: 0,
    name,
    picture: '',
    type: 'GAME',
    zoom: 1,
    focalX: 50,
    focalY: 50,
    createdAt,
    updatedAt: createdAt,
    months: months.map(([year, month]) => ({ id: 0, year, month })),
  };
}

const LIST = [
  media('Genshin 5.10', '2025-03-01T00:00:00.000Z', [[2025, 3], [2026, 1]]),
  media('arcane', '2026-01-01T00:00:00.000Z', []),
  media('Genshin 5.2', '2024-12-01T00:00:00.000Z', [[2025, 12], [2024, 12]]),
  media('Élite', '2025-06-01T00:00:00.000Z', [[2026, 1]]),
];

function names(sort: MediaSort | null): string[] {
  return sortMedia(LIST, sort).map((item) => item.name);
}

describe('sortMedia', () => {
  it('keeps the order without a sort', () => {
    expect(names(null)).toEqual(['Genshin 5.10', 'arcane', 'Genshin 5.2', 'Élite']);
  });

  it('sorts by name, ignoring case and accents and comparing numbers', () => {
    expect(names({ criterion: 'name', direction: 'asc' })).toEqual(['arcane', 'Élite', 'Genshin 5.2', 'Genshin 5.10']);
    expect(names({ criterion: 'name', direction: 'desc' })).toEqual(['Genshin 5.10', 'Genshin 5.2', 'Élite', 'arcane']);
  });

  it('sorts by date added', () => {
    expect(names({ criterion: 'dateAdded', direction: 'desc' })).toEqual([
      'arcane',
      'Élite',
      'Genshin 5.10',
      'Genshin 5.2',
    ]);
    expect(names({ criterion: 'dateAdded', direction: 'asc' })).toEqual([
      'Genshin 5.2',
      'Genshin 5.10',
      'Élite',
      'arcane',
    ]);
  });

  it('sorts by last month, keeping the order of ties and media without a month last', () => {
    expect(names({ criterion: 'lastMonth', direction: 'desc' })).toEqual([
      'Genshin 5.10',
      'Élite',
      'Genshin 5.2',
      'arcane',
    ]);
    expect(names({ criterion: 'lastMonth', direction: 'asc' })).toEqual([
      'Genshin 5.2',
      'Genshin 5.10',
      'Élite',
      'arcane',
    ]);
  });
});

describe('nextMediaSort', () => {
  it('cycles the name from A-Z to Z-A to no sort', () => {
    const first = nextMediaSort(null, 'name');
    const second = nextMediaSort(first, 'name');
    expect(first).toEqual({ criterion: 'name', direction: 'asc' });
    expect(second).toEqual({ criterion: 'name', direction: 'desc' });
    expect(nextMediaSort(second, 'name')).toBeNull();
  });

  it('cycles the dates from newest to oldest to no sort', () => {
    const first = nextMediaSort(null, 'dateAdded');
    const second = nextMediaSort(first, 'dateAdded');
    expect(first).toEqual({ criterion: 'dateAdded', direction: 'desc' });
    expect(second).toEqual({ criterion: 'dateAdded', direction: 'asc' });
    expect(nextMediaSort(second, 'dateAdded')).toBeNull();
  });

  it('restarts the cycle when switching to another criterion', () => {
    expect(nextMediaSort({ criterion: 'name', direction: 'desc' }, 'lastMonth')).toEqual({
      criterion: 'lastMonth',
      direction: 'desc',
    });
  });
});
