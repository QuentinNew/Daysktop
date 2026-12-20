import { access, mkdir, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';

export const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

export function songsDir(): string {
  return resolve(process.env.SONGS_DIR ?? 'uploads/songs');
}

/** A valid audio path is a bare file name: it can never point outside SONGS_DIR. */
export function isSafeAudioPath(audioPath: string): boolean {
  return audioPath.length > 0 && basename(audioPath) === audioPath && audioPath !== '.' && audioPath !== '..';
}

export function audioFilePath(audioPath: string): string {
  return resolve(songsDir(), audioPath);
}

export async function audioExists(audioPath: string | null): Promise<boolean> {
  if (!audioPath || !isSafeAudioPath(audioPath)) {
    return false;
  }
  try {
    await access(audioFilePath(audioPath));
    return true;
  } catch {
    return false;
  }
}

/** `<song id>-<slug of the name>.mp3`: readable, and unique thanks to the id. */
export function audioFileName(songId: number, name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return `${songId}-${slug || 'song'}.mp3`;
}

/** Writes the uploaded mp3 under `audioPath` (replacing any file already there). */
export async function saveAudio(audioPath: string, buffer: Buffer): Promise<void> {
  await mkdir(songsDir(), { recursive: true });
  await writeFile(audioFilePath(audioPath), buffer);
}

/** Moves an existing file to a new name; a missing file is left alone. */
export async function renameAudio(from: string, to: string): Promise<void> {
  if (from === to || !isSafeAudioPath(from) || !isSafeAudioPath(to)) {
    return;
  }
  await rename(audioFilePath(from), audioFilePath(to)).catch(() => undefined);
}

export async function removeAudio(audioPath: string | null): Promise<void> {
  if (!audioPath || !isSafeAudioPath(audioPath)) {
    return;
  }
  await unlink(audioFilePath(audioPath)).catch(() => undefined);
}
