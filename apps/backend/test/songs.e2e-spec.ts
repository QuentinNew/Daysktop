import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { SongsModule } from '../src/songs/songs.module.js';
import { SongsService } from '../src/songs/songs.service.js';
import { ImportModule } from '../src/import/import.module.js';
import { ImportService } from '../src/import/import.service.js';
import { ExportModule } from '../src/export/export.module.js';
import { ExportService } from '../src/export/export.service.js';
import { DaylioImportError } from '../src/import/import.errors.js';

const SONG = { name: 'Intro', source: 'Some game', picture: 'https://example.com/disk.png' };
const AUDIO = Buffer.from('fake mp3 bytes');

describe('Songs (e2e)', () => {
  let prisma: PrismaService;
  let songs: SongsService;
  let importService: ImportService;
  let exportService: ExportService;
  let userId: number;
  let otherUserId: number;
  let dir: string;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'daysktop-songs-'));
    process.env.SONGS_DIR = dir;

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [PrismaModule, SongsModule, ImportModule, ExportModule],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    prisma = app.get(PrismaService);
    songs = app.get(SongsService);
    importService = app.get(ImportService);
    exportService = app.get(ExportService);
  });

  afterAll(async () => {
    delete process.env.SONGS_DIR;
    await rm(dir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "song_months", "songs", "media_months", "media", "entries", "activities", "moods", "groups", "users" RESTART IDENTITY CASCADE',
    );
    userId = (await prisma.user.create({ data: { username: 'default' } })).id;
    otherUserId = (await prisma.user.create({ data: { username: 'other' } })).id;
    for (const file of await readdir(dir)) {
      await rm(join(dir, file));
    }
  });

  it('creates a song with its audio stored under a readable name', async () => {
    const song = await songs.create(userId, SONG, AUDIO);

    expect(song).toMatchObject({ ...SONG, months: [], hasAudio: true, audioPath: `${song.id}-intro.mp3` });
    expect(await readdir(dir)).toEqual([song.audioPath]);
  });

  it('builds a safe slug from accents, symbols and empty names', async () => {
    const accented = await songs.create(userId, { ...SONG, name: 'Café ☆ Théme!! ../x' }, AUDIO);
    const symbols = await songs.create(userId, { ...SONG, name: '★★★' }, AUDIO);

    expect(accented.audioPath).toBe(`${accented.id}-cafe-theme-x.mp3`);
    expect(symbols.audioPath).toBe(`${symbols.id}-song.mp3`);
  });

  it('renames the audio file when the song is renamed', async () => {
    const created = await songs.create(userId, SONG, AUDIO);

    const updated = await songs.update(userId, created.id, { name: 'Renamed' });

    expect(updated.audioPath).toBe(`${created.id}-renamed.mp3`);
    expect(await readdir(dir)).toEqual([updated.audioPath]);
    expect(updated.hasAudio).toBe(true);
  });

  it('replaces the audio file contents on a new upload', async () => {
    const created = await songs.create(userId, SONG, AUDIO);

    const updated = await songs.update(userId, created.id, {}, Buffer.from('new bytes'));

    expect(updated.audioPath).toBe(created.audioPath);
    expect(await readdir(dir)).toEqual([updated.audioPath]);
    expect(await readFile(join(dir, updated.audioPath!), 'utf8')).toBe('new bytes');
  });

  it('defaults the start time to 0 and updates it', async () => {
    const created = await songs.create(userId, SONG, AUDIO);
    expect(created.startTime).toBe(0);

    const updated = await songs.update(userId, created.id, { startTime: 12.5 });

    expect(updated.startTime).toBe(12.5);
  });

  it('keeps the audio file when updating something other than the name', async () => {
    const created = await songs.create(userId, SONG, AUDIO);

    const updated = await songs.update(userId, created.id, { source: 'Another game' });

    expect(updated.audioPath).toBe(created.audioPath);
  });

  it('deletes the audio file with the song', async () => {
    const created = await songs.create(userId, SONG, AUDIO);

    await songs.remove(userId, created.id);

    expect(await readdir(dir)).toEqual([]);
    await expect(songs.findOne(userId, created.id)).rejects.toThrow(NotFoundException);
  });

  it('allows a single song per month: assigning another one replaces it', async () => {
    const first = await songs.create(userId, SONG, AUDIO);
    const second = await songs.create(userId, { ...SONG, name: 'Other' }, AUDIO);

    await songs.assignMonth(userId, first.id, { year: 2026, month: 3 });
    await songs.assignMonth(userId, second.id, { year: 2026, month: 3 });

    const all = await songs.findAll(userId);
    expect(all.find((s) => s.id === first.id)?.months).toEqual([]);
    expect(all.find((s) => s.id === second.id)?.months).toMatchObject([{ year: 2026, month: 3 }]);
  });

  it('reuses one song across several months and unassigns a single month', async () => {
    const song = await songs.create(userId, SONG, AUDIO);
    await songs.assignMonth(userId, song.id, { year: 2026, month: 3 });
    await songs.assignMonth(userId, song.id, { year: 2026, month: 4 });

    const after = await songs.unassignMonth(userId, song.id, 2026, 3);

    expect(after.months).toMatchObject([{ year: 2026, month: 4 }]);
  });

  it('does not expose a song to another user', async () => {
    const song = await songs.create(userId, SONG, AUDIO);

    await expect(songs.findOne(otherUserId, song.id)).rejects.toThrow(NotFoundException);
  });

  it('reports a missing audio file with hasAudio=false', async () => {
    const song = await songs.create(userId, SONG, AUDIO);
    await rm(join(dir, song.audioPath!));

    expect((await songs.findOneWithAudioFlag(userId, song.id)).hasAudio).toBe(false);
  });

  it('exports songs with their relative audio path and re-imports them', async () => {
    const song = await songs.create(userId, { ...SONG, startTime: 42 }, AUDIO);
    await songs.assignMonth(userId, song.id, { year: 2026, month: 3 });

    const backup = await exportService.exportBackup(userId);

    expect(backup.songs).toEqual([
      {
        id: song.id,
        ...SONG,
        audioPath: song.audioPath,
        zoom: 1,
        focalX: 50,
        focalY: 50,
        startTime: 42,
        months: [{ year: 2026, month: 3 }],
      },
    ]);

    const result = await importService.importDaylioBackup(backup, userId);

    expect(result.songsImported).toBe(1);
    const reimported = await songs.findOneWithAudioFlag(userId, song.id);
    expect(reimported).toMatchObject({ audioPath: song.audioPath, hasAudio: true, startTime: 42 });
    expect(reimported.months).toMatchObject([{ year: 2026, month: 3 }]);
  });

  it('rejects an import where two songs share one audio file', async () => {
    const backup = await exportService.exportBackup(userId);
    const base = { ...SONG, audioPath: '1-intro.mp3', zoom: 1, focalX: 50, focalY: 50, months: [] };
    backup.songs = [
      { id: 1, ...base },
      { id: 2, ...base },
    ];

    await expect(importService.importDaylioBackup(backup, userId)).rejects.toThrow(DaylioImportError);
  });

  it('accepts an import with several songs without audio', async () => {
    const backup = await exportService.exportBackup(userId);
    const base = { ...SONG, audioPath: null, zoom: 1, focalX: 50, focalY: 50, months: [] };
    backup.songs = [
      { id: 1, ...base },
      { id: 2, ...base },
    ];

    const result = await importService.importDaylioBackup(backup, userId);

    expect(result.songsImported).toBe(2);
  });

  it('rejects an import whose audioPath escapes the songs folder', async () => {
    const backup = await exportService.exportBackup(userId);
    backup.songs = [
      { id: 1, ...SONG, audioPath: '../secret.mp3', zoom: 1, focalX: 50, focalY: 50, months: [] },
    ];

    await expect(importService.importDaylioBackup(backup, userId)).rejects.toThrow(DaylioImportError);
  });
});
