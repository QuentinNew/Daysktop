import JSZip from 'jszip';
import type { DaylioBackup } from './daylio-backup.types.js';
import { DaylioImportError } from './import.errors.js';

const DAYLIO_EXTENSION = '.daylio';
const BACKUP_ENTRY_BASENAME = 'backup.daylio';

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

  const decoded = Buffer.from(await entry.async('string'), 'base64').toString('utf-8');
  try {
    return JSON.parse(decoded) as DaylioBackup;
  } catch {
    throw new DaylioImportError('backup.daylio does not contain valid base64-encoded JSON');
  }
}
