import { MediaGroup } from '../../app/media/media-groups';
import { Media, MediaType } from '../../app/media/media.model';

const MONTHS = {
  october: { year: 2026, month: 10 },
  november: { year: 2026, month: 11 },
  december: { year: 2026, month: 12 },
  january: { year: 2027, month: 1 },
};

let nextMonthId = 1;

function media(
  id: number,
  name: string,
  type: MediaType,
  picture: string,
  addedOn: string,
  months: (keyof typeof MONTHS)[],
  focalY = 50,
): Media {
  const date = `${addedOn}T20:00:00.000Z`;
  return {
    id,
    name,
    picture,
    type,
    zoom: 1,
    focalX: 50,
    focalY,
    createdAt: date,
    updatedAt: date,
    months: months.map((month) => ({ id: nextMonthId++, ...MONTHS[month], position: id })),
  };
}

export const MEDIA: Media[] = [
  media(1, 'Stardew Valley', 'GAME', 'https://upload.wikimedia.org/wikipedia/en/f/fd/Logo_of_Stardew_Valley.png?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled', '2026-10-04', ['october', 'december'], 0),
  media(2, 'Dune', 'SERIE', 'https://m.media-amazon.com/images/M/MV5BNDhiOTAwMjktZDc0ZS00MzVmLWFkNzktOGEzZTdlNzcyNDAxXkEyXkFqcGc@._V1_FMjpg_UX1000_.jpg', '2026-10-13', ['december']),
  media(3, 'Outer Wilds', 'GAME', 'https://upload.wikimedia.org/wikipedia/en/f/f6/Outer_Wilds_Steam_artwork.jpg?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled', '2026-10-18', ['october', 'november'], 0),
  media(4, 'Arcane', 'SERIE', 'https://m.media-amazon.com/images/M/MV5BYjA2NzhlMDItNWRmZC00MzRjLWE3ZjAtZjBlZDAwOWY2ODdjXkEyXkFqcGc@._V1_FMjpg_UX1000_.jpg', '2026-11-03', ['november']),
  media(5, 'Hades', 'GAME', 'https://upload.wikimedia.org/wikipedia/en/c/cc/Hades_cover_art.jpg?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=original', '2026-11-07', ['november']),
  media(6, 'Celeste', 'GAME', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Celeste_box_art_full.png/960px-Celeste_box_art_full.png?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=thumbnail', '2026-12-02', ['december'], 0),
  media(7, 'Silksong', 'GAME', 'https://upload.wikimedia.org/wikipedia/en/0/05/Silksong.jpg?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled', '2026-12-06', ['december']),
  media(8, 'Project Hail Mary', 'OTHER', 'https://upload.wikimedia.org/wikipedia/en/a/ad/Project_Hail_Mary%2C_First_Edition_Cover_%282021%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original', '2027-01-03', ['january']),
  media(9, 'Balatro', 'GAME', 'https://upload.wikimedia.org/wikipedia/en/8/89/Balatro_cover.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original', '2027-01-05', ['january']),
  media(10, 'Blue Eye Samurai', 'SERIE', 'https://upload.wikimedia.org/wikipedia/en/9/93/Blue_Eye_Samurai_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original', '2027-01-13', ['january'], 0),
  media(11, 'Baldur\'s Gate 3', 'GAME', 'https://upload.wikimedia.org/wikipedia/en/1/12/Baldur%27s_Gate_3_cover_art.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original', '2027-01-17', ['january'], 0),
];

export const MEDIA_GROUPS: MediaGroup[] = [{ id: 1, name: 'Platformers', pattern: 'celeste|silksong' }];
