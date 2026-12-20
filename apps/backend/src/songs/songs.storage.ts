import { randomUUID } from 'node:crypto';
import { access, mkdir, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';

export const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

export function songsDir(): string {
  return resolve(process.env.SONGS_DIR ?? 'uploads/songs');
}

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

function isMissingFile(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT';
}

export async function saveAudio(audioPath: string, buffer: Buffer): Promise<void> {
  await mkdir(songsDir(), { recursive: true });
  const staged = audioFilePath(`.upload-${randomUUID()}.tmp`);
  try {
    await writeFile(staged, buffer);
    await rename(staged, audioFilePath(audioPath));
  } catch (error) {
    await unlink(staged).catch(() => undefined);
    throw error;
  }
}

export async function renameAudio(from: string, to: string): Promise<void> {
  if (from === to || !isSafeAudioPath(from) || !isSafeAudioPath(to)) {
    return;
  }
  await rename(audioFilePath(from), audioFilePath(to)).catch((error: unknown) => {
    if (!isMissingFile(error)) {
      throw error;
    }
  });
}

export async function removeAudio(audioPath: string | null): Promise<void> {
  if (!audioPath || !isSafeAudioPath(audioPath)) {
    return;
  }
  await unlink(audioFilePath(audioPath)).catch((error: unknown) => {
    if (!isMissingFile(error)) {
      throw error;
    }
  });
}
