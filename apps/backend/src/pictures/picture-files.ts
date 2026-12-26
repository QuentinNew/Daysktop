import type { Dirent, Stats } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { PictureType } from '@prisma/client';
import ExifReader from 'exifreader';

export interface PictureFile {
  path: string;
  type: PictureType;
  stats: Stats;
}

/** Formats that browsers can display. */
const TYPES: Record<string, PictureType> = {
  '.jpg': PictureType.IMAGE,
  '.jpeg': PictureType.IMAGE,
  '.png': PictureType.IMAGE,
  '.webp': PictureType.IMAGE,
  '.gif': PictureType.IMAGE,
  '.avif': PictureType.IMAGE,
  '.mp4': PictureType.VIDEO,
  '.webm': PictureType.VIDEO,
  '.mov': PictureType.VIDEO,
};

/** System content: `.thumbnails`, `._photo.jpg` written by macOS, `$RECYCLE.BIN`... */
const HIDDEN_NAME = /^[.$]/;

const EXIF_BYTES = 128 * 1024;
const PARALLEL_READS = 32;

async function mapInBatches<T, R>(items: T[], map: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += PARALLEL_READS) {
    results.push(...(await Promise.all(items.slice(i, i + PARALLEL_READS).map(map))));
  }
  return results;
}

/**
 * Throws when the folder itself cannot be read.
 * `unreadable` has the subfolders and files that exist but cannot be read.
 */
export async function findPictureFiles(folder: string): Promise<{ files: PictureFile[]; unreadable: string[] }> {
  const files: string[] = [];
  const unreadable: string[] = [];

  const skip = (path: string) => (error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') {
      unreadable.push(relative(folder, path));
    }
    return null;
  };

  async function listFiles(entries: Dirent[]): Promise<void> {
    for (const entry of entries) {
      const path = join(entry.parentPath, entry.name);
      if (HIDDEN_NAME.test(entry.name)) {
        continue;
      }
      if (entry.isDirectory()) {
        // A protected subfolder must not hide the pictures of the others.
        await listFiles((await readdir(path, { withFileTypes: true }).catch(skip(path))) ?? []);
      } else if (entry.isFile()) {
        files.push(path);
      }
    }
  }

  await listFiles(await readdir(folder, { withFileTypes: true }));
  const pictures = files.flatMap((path) => {
    const type = TYPES[extname(path).toLowerCase()];
    return type ? [{ path, type }] : [];
  });
  const found = await mapInBatches(pictures, async ({ path, type }) => {
    const stats = await stat(path).catch(skip(path));
    return stats && { path: relative(folder, path), type, stats };
  });
  return { files: found.filter((picture) => picture !== null), unreadable };
}

/** Dates are local times stored as if they were UTC, like the ones written by cameras. */
async function readTakenAt(path: string): Promise<Date | null> {
  try {
    const { DateTimeOriginal } = await ExifReader.load(path, { length: EXIF_BYTES });
    const [date, time] = DateTimeOriginal!.description.split(' ');
    const takenAt = new Date(`${date.replaceAll(':', '-')}T${time}Z`);
    return Number.isNaN(takenAt.getTime()) ? null : takenAt;
  } catch {
    return null;
  }
}

function earliestFileDate({ birthtimeMs, mtimeMs }: Stats): Date {
  // Some file systems have no creation date.
  const date = new Date(Math.min(birthtimeMs || mtimeMs, mtimeMs));
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
}

export async function addTakenAt(folder: string, files: PictureFile[]): Promise<(PictureFile & { takenAt: Date })[]> {
  return mapInBatches(files, async (file) => {
    const takenAt = file.type === PictureType.IMAGE ? await readTakenAt(join(folder, file.path)) : null;
    return { ...file, takenAt: takenAt ?? earliestFileDate(file.stats) };
  });
}
