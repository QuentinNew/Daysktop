import { Media, MediaType } from '../../app/media/media.model';

const MONTH_IDS = { october: 10, november: 11, december: 12 };

let nextMonthId = 1;

function media(
  id: number,
  name: string,
  type: MediaType,
  picture: string,
  addedOn: string,
  months: (keyof typeof MONTH_IDS)[],
): Media {
  const date = `${addedOn}T20:00:00.000Z`;
  return {
    id,
    name,
    picture,
    type,
    zoom: 1,
    focalX: 50,
    focalY: 50,
    createdAt: date,
    updatedAt: date,
    months: months.map((month) => ({ id: nextMonthId++, year: 2026, month: MONTH_IDS[month] })),
  };
}

function placeholder(title: string, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${color}"/><text x="300" y="320" fill="#fff" font-family="sans-serif" font-size="56" font-weight="700" text-anchor="middle">${title}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const MEDIA: Media[] = [
  media(1, 'Stardew Valley', 'GAME', placeholder('Stardew Valley', '#4c8c3f'), '2026-10-04', ['october', 'december']),
  media(2, 'Severance', 'SERIE', placeholder('Severance', '#2f6f7e'), '2026-10-08', ['october']),
  media(3, 'Dune', 'OTHER', placeholder('Dune', '#c27a35'), '2026-10-13', ['october', 'november']),
  media(4, 'Outer Wilds', 'GAME', placeholder('Outer Wilds', '#b8562e'), '2026-10-18', ['october', 'november']),
  media(5, 'Arcane', 'SERIE', placeholder('Arcane', '#5a3f8c'), '2026-11-03', ['november']),
  media(6, 'Hades', 'GAME', placeholder('Hades', '#a32a2a'), '2026-11-07', ['november']),
  media(7, 'Celeste', 'GAME', placeholder('Celeste', '#3f5fa8'), '2026-12-02', ['december']),
  media(8, 'The Bear', 'SERIE', placeholder('The Bear', '#33475b'), '2026-12-06', ['december']),
];
