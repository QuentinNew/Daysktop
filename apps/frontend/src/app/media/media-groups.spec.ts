import { describe, expect, it } from 'vitest';
import { groupMedia, mediaMatching, mosaicMedia, parsePattern } from './media-groups';
import { sortMedia } from './media-sort';
import { Media } from './media.model';

function media(name: string, ...months: [number, number][]): Media {
  return { name, months: months.map(([year, month]) => ({ id: 0, year, month, position: 0 })) } as Media;
}

const names = (list: { name: string }[]) => list.map(({ name }) => name);

describe('media groups', () => {
  it('matches anywhere in the name, whatever the case', () => {
    const list = [media('Zenless Zone Zero 1.0'), media('ZENLESS Zone Zerro 2.0'), media('Zero Escape')];
    expect(names(mediaMatching(list, 'zone zerr?o'))).toEqual(['Zenless Zone Zero 1.0', 'ZENLESS Zone Zerro 2.0']);
    expect(names(mediaMatching(list, '^zero'))).toEqual(['Zero Escape']);
  });

  it('matches nothing with an empty or invalid regex', () => {
    expect(['', ' ', '('].map(parsePattern)).toEqual([null, null, null]);
    expect(mediaMatching([media('(')], '(')).toEqual([]);
  });

  it('keeps the media without a group apart, and the groups without media', () => {
    const { grouped, ungrouped } = groupMedia(
      [media('Persona 3'), media('Tetris')],
      [
        { id: 1, name: 'Persona', pattern: 'persona' },
        { id: 2, name: 'Threes', pattern: '3' },
        { id: 3, name: 'Empty', pattern: 'zelda' },
      ],
    );
    expect(grouped.map((group) => names(group.media))).toEqual([['Persona 3'], ['Persona 3'], []]);
    expect(names(ungrouped)).toEqual(['Tetris']);
  });

  it('shows the 4 media with the latest months', () => {
    const list = [media('None'), media('A', [2025, 12]), media('B', [2026, 2], [2024, 1]), media('C', [2026, 1]), media('D', [2023, 1])];
    expect(names(mosaicMedia(list))).toEqual(['B', 'C', 'A', 'D']);
  });

  it('sorts what has no date or month last in both directions', () => {
    const list = [
      { name: 'Empty', createdAt: null, months: [] },
      { name: 'Old', createdAt: '2025-01-01T00:00:00.000Z', months: media('', [2025, 1]).months },
      { name: 'New', createdAt: '2026-01-01T00:00:00.000Z', months: media('', [2026, 1]).months },
    ];
    for (const criterion of ['dateAdded', 'lastMonth'] as const) {
      expect(names(sortMedia(list, { criterion, direction: 'asc' }))).toEqual(['Old', 'New', 'Empty']);
      expect(names(sortMedia(list, { criterion, direction: 'desc' }))).toEqual(['New', 'Old', 'Empty']);
    }
  });
});
