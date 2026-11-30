import JSZip from 'jszip';
import type { DaylioBackup } from './daylio-backup.types.js';
import { DaylioImportError } from './import.errors.js';

const DAYLIO_EXTENSION = '.daylio';
const BACKUP_ENTRY_BASENAME = 'backup.daylio';
/** Cap on the expanded backup.daylio entry: a tiny compressed archive must not expand to unbounded memory. */
const MAX_BACKUP_ENTRY_SIZE = 100 * 1024 * 1024;

export function isDaylioArchive(fileName: string): boolean {
  return fileName.toLowerCase().endsWith(DAYLIO_EXTENSION);
}

export async function parseBackupBuffer(
  buffer: Buffer,
  fileName: string,
): Promise<DaylioBackup> {
  if (isDaylioArchive(fileName)) {
    return parseDaylioArchive(buffer);
  }
  return parseJsonBuffer(buffer);
}

function parseJsonBuffer(buffer: Buffer): DaylioBackup {
  try {
    return JSON.parse(buffer.toString('utf-8')) as DaylioBackup;
  } catch {
    throw new DaylioImportError('Uploaded file is not valid JSON');
  }
}

async function parseDaylioArchive(buffer: Buffer): Promise<DaylioBackup> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new DaylioImportError('Uploaded .daylio file is not a valid archive');
  }

  const entry = Object.values(zip.files).find(
    (file) => !file.dir && file.name.split('/').pop() === BACKUP_ENTRY_BASENAME,
  );
  if (!entry) {
    throw new DaylioImportError('The .daylio archive does not contain a backup.daylio file');
  }

  let base64: string;
  try {
    base64 = await extractEntryBounded(entry);
  } catch (error) {
    if (error instanceof DaylioImportError) {
      throw error;
    }
    throw new DaylioImportError('Could not extract backup.daylio from the .daylio archive');
  }

  const decoded = Buffer.from(base64, 'base64').toString('utf-8');
  try {
    return JSON.parse(decoded) as DaylioBackup;
  } catch {
    throw new DaylioImportError('backup.daylio does not contain valid base64-encoded JSON');
  }
}

async function extractEntryBounded(entry: JSZip.JSZipObject): Promise<string> {
  const stream = entry.nodeStream('nodebuffer');
  const chunks: Buffer[] = [];
  let size = 0;
  await new Promise<void>((resolve, reject) => {
    stream.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BACKUP_ENTRY_SIZE) {
        stream.pause();
        reject(
          new DaylioImportError(
            `backup.daylio exceeds the maximum allowed size of ${MAX_BACKUP_ENTRY_SIZE} bytes`,
          ),
        );
        return;
      }
      chunks.push(chunk);
    });
    stream.on('error', (error: Error) => reject(error));
    stream.on('end', () => resolve());
  });
  return Buffer.concat(chunks).toString('utf-8');
}
