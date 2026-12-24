import { Song } from '../app/songs/song.model';
import { SONG_SECONDS } from './data/songs';

const SAMPLE_RATE = 8000;
const HEADER_BYTES = 44;
const SILENCE = 128;

const urls = new Map<number, string>();

/** A silent track, so that the player works without publishing any music. */
export function songAudioUrl({ id }: Pick<Song, 'id' | 'audioPath'>): string {
  let url = urls.get(id);
  if (!url) {
    url = URL.createObjectURL(silentWav(SONG_SECONDS[id]));
    urls.set(id, url);
  }
  return url;
}

function silentWav(seconds: number): Blob {
  const dataBytes = seconds * SAMPLE_RATE;
  const bytes = new Uint8Array(HEADER_BYTES + dataBytes).fill(SILENCE);
  const view = new DataView(bytes.buffer);
  const writeText = (offset: number, text: string) => bytes.set(new TextEncoder().encode(text), offset);

  writeText(0, 'RIFF');
  view.setUint32(4, HEADER_BYTES - 8 + dataBytes, true);
  writeText(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); // format chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true); // bytes per second
  view.setUint16(32, 1, true); // bytes per sample
  view.setUint16(34, 8, true); // bits per sample
  writeText(36, 'data');
  view.setUint32(40, dataBytes, true);

  return new Blob([bytes], { type: 'audio/wav' });
}
