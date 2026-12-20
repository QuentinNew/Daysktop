import { randomUUID } from 'node:crypto';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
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

/** Writes the uploaded mp3 under a fresh name and returns that name. */
export async function saveAudio(buffer: Buffer): Promise<string> {
  await mkdir(songsDir(), { recursive: true });
  const audioPath = `${randomUUID()}.mp3`;
  await writeFile(audioFilePath(audioPath), buffer);
  return audioPath;
}

export async function removeAudio(audioPath: string | null): Promise<void> {
  if (!audioPath || !isSafeAudioPath(audioPath)) {
    return;
  }
  await unlink(audioFilePath(audioPath)).catch(() => undefined);
}
