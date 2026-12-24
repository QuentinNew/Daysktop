import { Song } from '../../app/songs/song.model';
import { MEDIA } from './media';

export const SONGS: Song[] = [
  {
    id: 1,
    name: 'Song name',
    source: 'Hades',
    picture: MEDIA.find(({ name }) => name === 'Hades')!.picture,
    zoom: 1,
    focalX: 50,
    focalY: 50,
    startTime: 0,
    audioPath: null,
    hasAudio: false,
    createdAt: '2026-11-07T20:00:00.000Z',
    updatedAt: '2026-11-07T20:00:00.000Z',
    months: [{ id: 1, year: 2026, month: 11 }],
  },
];
