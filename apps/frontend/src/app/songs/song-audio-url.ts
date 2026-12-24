import { Song } from './song.model';

/** The `preview` build replaces this file with `src/preview/song-audio-url.ts`. */
export function songAudioUrl(song: Pick<Song, 'id' | 'audioPath'>): string {
  return `/api/songs/${song.id}/audio?f=${encodeURIComponent(song.audioPath ?? '')}`;
}
