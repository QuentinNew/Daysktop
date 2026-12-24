import { Song } from '../../app/songs/song.model';
import { MEDIA } from './media';

function song(id: number, name: string, source: string, picture: string, month: number): Song {
  const date = `2026-${month}-01T20:00:00.000Z`;
  return {
    id,
    name,
    source,
    picture,
    zoom: 1,
    focalX: 50,
    focalY: 50,
    startTime: 0,
    audioPath: `${id}.wav`,
    hasAudio: true,
    createdAt: date,
    updatedAt: date,
    months: [{ id, year: 2026, month }],
  };
}

function cover(media: string): string {
  return MEDIA.find(({ name }) => name === media)!.picture;
}

export const SONGS: Song[] = [
  song(1, 'Timber Hearth', 'Outer Wilds', cover('Outer Wilds'), 10),
  song(2, 'Good Riddance', 'Hades', cover('Hades'), 11),
  song(3, 'Jingle Bells', 'Christmas', 'https://i.ytimg.com/vi/3CWJNqyub3o/maxresdefault.jpg', 12),
];

/** Length of the silent track of each song, by id. */
export const SONG_SECONDS: Record<number, number> = { 1: 134, 2: 187, 3: 156 };
