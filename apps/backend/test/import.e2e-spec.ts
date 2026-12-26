import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import JSZip from 'jszip';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { ImportModule } from '../src/import/import.module.js';
import { ImportService } from '../src/import/import.service.js';
import { DaylioImportError } from '../src/import/import.errors.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => join(__dirname, 'fixtures', name);

async function makeDaylioArchive(json: Buffer | string): Promise<Buffer> {
  const zip = new JSZip();
  zip.file('backup.daylio', Buffer.from(json).toString('base64'));
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

describe('Daylio import (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let importService: ImportService;
  let userId: number;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [PrismaModule, ImportModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    prisma = app.get(PrismaService);
    importService = app.get(ImportService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "media_months", "media", "entries", "activities", "moods", "groups", "users" RESTART IDENTITY CASCADE',
    );
    const user = await prisma.user.create({ data: { username: 'default' } });
    userId = user.id;
  });

  it('imports groups, moods, activities and entries from a Daylio backup', async () => {
    const result = await importService.importDaylioBackupFile(fixture('daylio-basic.json'), userId);

    expect(result).toEqual({
      groupsImported: 2,
      moodsImported: 3,
      activitiesImported: 3,
      entriesImported: 2,
      entriesSkippedExisting: 0,
      entriesSkippedCollision: 0,
      mediaImported: 0,
      songsImported: 0,
    });

    const groups = await prisma.group.findMany({ orderBy: { order: 'asc' } });
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ name: 'Feelings', order: 1, daylioId: 1 });
    expect(groups[1]).toMatchObject({ name: 'Health', order: 2, daylioId: 2 });

    const activities = await prisma.activity.findMany({ orderBy: { order: 'asc' } });
    expect(activities).toHaveLength(3);
    expect(activities.find((a) => a.daylioId === 10)).toMatchObject({
      name: 'happy',
      icon: '100',
      order: 1,
      archived: false,
    });
    expect(activities.find((a) => a.daylioId === 12)).toMatchObject({
      name: 'old-tag',
      archived: true,
    });

    const moods = await prisma.mood.findMany({ orderBy: { daylioId: 'asc' } });
    expect(moods).toHaveLength(3);
    expect(moods[0]).toMatchObject({
      name: 'Super',
      moodGroupId: 1,
      icon: '200',
      archived: false,
      color: '#2ba597',
    });
    expect(moods[1]).toMatchObject({
      name: 'Cheerful',
      moodGroupId: 2,
      archived: false,
      color: '#59d068',
    });
    expect(moods[2]).toMatchObject({
      name: 'Bad',
      moodGroupId: 4,
      archived: true,
      color: '#ffad62',
    });

    const entries = await prisma.entry.findMany({
      include: { activities: true, mood: true },
      orderBy: { localDate: 'asc' },
    });
    expect(entries).toHaveLength(2);

    const [first, second] = entries;
    expect(first.note).toBe('First entry<br><br>Feeling good.');
    expect(first.isFavorite).toBe(false);
    expect(first.mood?.name).toBe('Super');
    expect(first.activities.map((a) => a.name).sort()).toEqual(['happy', 'tired']);
    expect(first.localDate.toISOString().slice(0, 10)).toBe('2024-01-01');

    expect(second.note).toBe('Second entry');
    expect(second.isFavorite).toBe(true);
    expect(second.mood?.name).toBe('Cheerful');
    expect(second.activities.map((a) => a.name)).toEqual(['happy']);
    expect(second.localDate.toISOString().slice(0, 10)).toBe('2024-01-02');
  });

  it('is idempotent: re-running the same import adds nothing new', async () => {
    const first = await importService.importDaylioBackupFile(fixture('daylio-basic.json'), userId);
    expect(first.entriesImported).toBe(2);

    const second = await importService.importDaylioBackupFile(fixture('daylio-basic.json'), userId);
    expect(second).toEqual({
      groupsImported: 2,
      moodsImported: 3,
      activitiesImported: 3,
      entriesImported: 0,
      entriesSkippedExisting: 2,
      entriesSkippedCollision: 0,
      mediaImported: 0,
      songsImported: 0,
    });

    expect(await prisma.group.count()).toBe(2);
    expect(await prisma.activity.count()).toBe(3);
    expect(await prisma.mood.count()).toBe(3);
    expect(await prisma.entry.count()).toBe(2);
  });

  describe('when some imported days already have an entry', () => {
    // daylio-basic.json holds 2024-01-01 and 2024-01-02; 2024-01-05 is not in it.
    beforeEach(async () => {
      const mood = await prisma.mood.create({ data: { name: 'Local mood', moodGroupId: 3 } });
      const group = await prisma.group.create({ data: { name: 'Local group', userId } });
      const activity = await prisma.activity.create({
        data: { name: 'Local activity', userId, groupId: group.id },
      });
      for (const day of ['2024-01-01', '2024-01-05']) {
        await prisma.entry.create({
          data: {
            userId,
            localDate: new Date(day),
            note: `Local ${day}`,
            isFavorite: true,
            moodId: mood.id,
            activities: { connect: { id: activity.id } },
          },
        });
      }
    });

    const readEntries = async () => {
      const entries = await prisma.entry.findMany({
        include: { activities: true, mood: true },
        orderBy: { localDate: 'asc' },
      });
      return entries.map((entry) => ({
        day: entry.localDate.toISOString().slice(0, 10),
        note: entry.note,
        isFavorite: entry.isFavorite,
        mood: entry.mood?.name,
        activities: entry.activities.map((a) => a.name).sort(),
      }));
    };

    const localEntry = (day: string) => ({
      day,
      note: `Local ${day}`,
      isFavorite: true,
      mood: 'Local mood',
      activities: ['Local activity'],
    });

    const upload = (name: string) =>
      request(app.getHttpServer()).post('/import/daylio').attach('file', fixture(name), name);

    it.each([undefined, 'false'])('keeps them when replaceEntries is %s', async (value) => {
      const req = upload('daylio-basic.json');
      if (value !== undefined) {
        req.field('replaceEntries', value);
      }
      const res = await req.expect(201);

      expect(res.body).toMatchObject({ entriesImported: 1, entriesSkippedExisting: 1 });
      const entries = await readEntries();
      expect(entries).toHaveLength(3);
      expect(entries[0]).toEqual(localEntry('2024-01-01'));
      expect(entries[1]?.note).toBe('Second entry');
      expect(entries[2]).toEqual(localEntry('2024-01-05'));
    });

    it('overwrites only the days of the file when replaceEntries is true', async () => {
      const res = await upload('daylio-basic.json').field('replaceEntries', 'true').expect(201);

      expect(res.body).toMatchObject({ entriesImported: 2, entriesSkippedExisting: 0 });
      const entries = await readEntries();
      expect(entries).toHaveLength(3);
      expect(entries[0]).toEqual({
        day: '2024-01-01',
        note: 'First entry<br><br>Feeling good.',
        isFavorite: false,
        mood: 'Super',
        activities: ['happy', 'tired'],
      });
      expect(entries[1]?.note).toBe('Second entry');
      expect(entries[2]).toEqual(localEntry('2024-01-05'));
    });

    it('restores every entry when an import with replaceEntries fails midway', async () => {
      const backup = JSON.parse(await readFile(fixture('daylio-basic.json'), 'utf8'));
      // The first day is valid and gets overwritten before the second one fails.
      backup.dayEntries.sort((a: { day: number }, b: { day: number }) => a.day - b.day);
      backup.dayEntries[1].mood = 999999;

      await request(app.getHttpServer())
        .post('/import/daylio')
        .attach('file', Buffer.from(JSON.stringify(backup)), 'export.json')
        .field('replaceEntries', 'true')
        .expect(400);

      expect(await readEntries()).toEqual([localEntry('2024-01-01'), localEntry('2024-01-05')]);
    });
  });

  describe('when several dayEntries fall on the same day', () => {
    const readNotes = async () =>
      (await prisma.entry.findMany({ orderBy: { position: 'asc' } })).map(({ note }) => note);

    it('keeps the 3 earliest, in order', async () => {
      const result = await importService.importDaylioBackupFile(fixture('daylio-collision.json'), userId);

      expect(result.entriesImported).toBe(3);
      expect(result.entriesSkippedCollision).toBe(1);
      expect(await readNotes()).toEqual(['Morning', 'Noon', 'Evening']);
    });

    it('skips the whole day when it already has an entry', async () => {
      await prisma.entry.create({ data: { userId, localDate: new Date('2024-01-05'), note: 'Local' } });

      const result = await importService.importDaylioBackupFile(fixture('daylio-collision.json'), userId);

      expect(result).toMatchObject({ entriesImported: 0, entriesSkippedExisting: 3 });
      expect(await readNotes()).toEqual(['Local']);
    });

    it('replaces the whole day with replaceEntries, even with fewer entries', async () => {
      await importService.importDaylioBackupFile(fixture('daylio-collision.json'), userId);
      const backup = JSON.parse(await readFile(fixture('daylio-collision.json'), 'utf8'));
      backup.dayEntries = [{ ...backup.dayEntries[0], note: 'Only one' }];

      await importService.importDaylioBackup(backup, userId, true);

      expect(await readNotes()).toEqual(['Only one']);
    });

    it('never deletes a day added by another import after the check, without replaceEntries', async () => {
      await prisma.entry.create({ data: { userId, localDate: new Date('2024-01-05'), note: 'Local' } });
      const transaction = prisma.$transaction.bind(prisma) as (run: (tx: any) => unknown, options: object) => any;
      const override = (target: any, key: string, value: unknown) =>
        new Proxy(target, { get: (object, property) => (property === key ? value : object[property]) });
      const spy = vi
        .spyOn(prisma, '$transaction')
        .mockImplementationOnce(((run: (tx: any) => unknown, options: object) =>
          transaction((tx) => run(override(tx, 'entry', override(tx.entry, 'count', async () => 0))), options)) as any);

      await expect(
        importService.importDaylioBackupFile(fixture('daylio-collision.json'), userId),
      ).rejects.toMatchObject({ code: 'P2002' });
      spy.mockRestore();

      expect(await readNotes()).toEqual(['Local']);
    });
  });

  it('fails the whole import when a dayEntry references an unknown mood id', async () => {
    await expect(
      importService.importDaylioBackupFile(fixture('daylio-missing-mood.json'), userId),
    ).rejects.toThrow(DaylioImportError);

    expect(await prisma.entry.count()).toBe(0);
    expect(await prisma.mood.count()).toBe(0);
    expect(await prisma.activity.count()).toBe(0);
  });

  it('fails the whole import when a dayEntry references an unknown tag id', async () => {
    await expect(
      importService.importDaylioBackupFile(fixture('daylio-missing-tag.json'), userId),
    ).rejects.toThrow(DaylioImportError);

    expect(await prisma.entry.count()).toBe(0);
    expect(await prisma.mood.count()).toBe(0);
    expect(await prisma.activity.count()).toBe(0);
  });

  it('imports media alongside a Daylio-shaped backup', async () => {
    const result = await importService.importDaylioBackupFile(fixture('daylio-with-media.json'), userId);

    expect(result.mediaImported).toBe(2);

    const media = await prisma.media.findMany({ include: { months: true }, orderBy: { id: 'asc' } });
    expect(media).toHaveLength(2);
    expect(media[0]).toMatchObject({
      id: 1,
      name: 'Elden Ring',
      picture: 'https://example.com/elden.png',
      type: 'GAME',
      zoom: 1.5,
      focalX: 40,
      focalY: 60,
    });
    expect(media[0]?.months).toEqual([expect.objectContaining({ year: 2024, month: 1 })]);
    expect(media[1]).toMatchObject({ id: 2, name: 'Arcane', type: 'SERIE' });
  });

  it('orders the media of a month by id when the backup has no positions', async () => {
    const item = { picture: 'x.png', type: 'GAME' as const, zoom: 1, focalX: 50, focalY: 50 };
    const months = [{ year: 2024, month: 1 }];
    await importService.importDaylioBackup(
      {
        tag_groups: [],
        tags: [],
        customMoods: [],
        dayEntries: [],
        media: [
          { ...item, id: 7, name: 'Later', months },
          { ...item, id: 3, name: 'Earlier', months },
        ],
      },
      userId,
    );

    const ordered = await prisma.mediaMonth.findMany({ orderBy: { position: 'asc' } });
    expect(ordered.map(({ mediaId }) => mediaId)).toEqual([3, 7]);
  });

  it('ignores media when the backup has no media key (a real Daylio file)', async () => {
    const result = await importService.importDaylioBackupFile(fixture('daylio-basic.json'), userId);

    expect(result.mediaImported).toBe(0);
    expect(await prisma.media.count()).toBe(0);
  });

  it('replaces existing media wholesale on re-import, while entries are skipped as already existing', async () => {
    const first = await importService.importDaylioBackupFile(fixture('daylio-with-media.json'), userId);
    expect(first.entriesImported).toBe(1);
    expect(first.mediaImported).toBe(2);

    const second = await importService.importDaylioBackup(
      {
        tag_groups: [],
        tags: [],
        customMoods: [],
        dayEntries: [],
        media: [
          {
            id: 5,
            name: 'Replacement Only',
            picture: 'https://example.com/replacement.png',
            type: 'OTHER',
            zoom: 1,
            focalX: 50,
            focalY: 50,
            months: [],
          },
        ],
      },
      userId,
    );

    expect(second.mediaImported).toBe(1);
    expect(await prisma.entry.count()).toBe(1);

    const media = await prisma.media.findMany();
    expect(media).toHaveLength(1);
    expect(media[0]).toMatchObject({ id: 5, name: 'Replacement Only' });
  });

  it('imports a .daylio archive (zip containing base64 backup.daylio) via importDaylioBackupUpload', async () => {
    const archive = await makeDaylioArchive(await readFile(fixture('daylio-basic.json')));

    const result = await importService.importDaylioBackupUpload(
      archive,
      'backup_2026_11_21.daylio',
      userId,
    );

    expect(result).toEqual({
      groupsImported: 2,
      moodsImported: 3,
      activitiesImported: 3,
      entriesImported: 2,
      entriesSkippedExisting: 0,
      entriesSkippedCollision: 0,
      mediaImported: 0,
      songsImported: 0,
    });
    expect(await prisma.entry.count()).toBe(2);
  });

  it('imports a .daylio archive from disk via importDaylioBackupFile (CLI path)', async () => {
    const archive = await makeDaylioArchive(await readFile(fixture('daylio-basic.json')));
    const tmpPath = join(tmpdir(), `daysktop-test-${process.pid}.daylio`);
    await writeFile(tmpPath, archive);
    try {
      const result = await importService.importDaylioBackupFile(tmpPath, userId);
      expect(result.entriesImported).toBe(2);
      expect(await prisma.entry.count()).toBe(2);
    } finally {
      await rm(tmpPath, { force: true });
    }
  });

  it('rejects a .daylio file that is not a valid zip archive', async () => {
    await expect(
      importService.importDaylioBackupUpload(Buffer.from('definitely not a zip'), 'backup.daylio', userId),
    ).rejects.toThrow(DaylioImportError);
  });

  it('rejects a .daylio archive without a backup.daylio entry', async () => {
    const zip = new JSZip();
    zip.file('readme.txt', 'hello');
    const archive = await zip.generateAsync({ type: 'nodebuffer' });

    await expect(
      importService.importDaylioBackupUpload(archive, 'backup.daylio', userId),
    ).rejects.toThrow(DaylioImportError);
  });

  it('rejects a .daylio archive whose backup.daylio is not base64-encoded JSON', async () => {
    const zip = new JSZip();
    zip.file('backup.daylio', '!!! not base64 json !!!');
    const archive = await zip.generateAsync({ type: 'nodebuffer' });

    await expect(
      importService.importDaylioBackupUpload(archive, 'backup.daylio', userId),
    ).rejects.toThrow(DaylioImportError);
  });

  it('POST /import/daylio imports an uploaded .daylio archive', async () => {
    const archive = await makeDaylioArchive(await readFile(fixture('daylio-basic.json')));

    const res = await request(app.getHttpServer())
      .post('/import/daylio')
      .attach('file', archive, 'backup_2026_11_21.daylio')
      .expect(201);

    expect(res.body).toMatchObject({ entriesImported: 2, groupsImported: 2 });
    expect(await prisma.entry.count()).toBe(2);
  });

  it('POST /import/daylio still accepts a plain .json upload', async () => {
    const res = await request(app.getHttpServer())
      .post('/import/daylio')
      .attach('file', fixture('daylio-basic.json'), 'daysktop-export.json')
      .expect(201);

    expect(res.body).toMatchObject({ entriesImported: 2 });
    expect(await prisma.entry.count()).toBe(2);
  });

  it('POST /import/daylio returns 400 with a clear message for a corrupt .daylio archive', async () => {
    const res = await request(app.getHttpServer())
      .post('/import/daylio')
      .attach('file', Buffer.from('definitely not a zip'), 'backup.daylio')
      .expect(400);

    expect(res.body.message).toBe('Uploaded .daylio file is not a valid archive');
  });

  it('POST /import/daylio returns 400 for an invalid .json upload', async () => {
    const res = await request(app.getHttpServer())
      .post('/import/daylio')
      .attach('file', Buffer.from('not json'), 'export.json')
      .expect(400);

    expect(res.body.message).toBe('Uploaded file is not valid JSON');
  });

  it('rejects a .daylio archive whose backup.daylio expands beyond the size cap', async () => {
    const zip = new JSZip();
    // 101 MB of repeated data: compresses to almost nothing, expands past the cap
    zip.file('backup.daylio', 'A'.repeat(101 * 1024 * 1024));
    const archive = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

    await expect(
      importService.importDaylioBackupUpload(archive, 'backup.daylio', userId),
    ).rejects.toThrow(/maximum allowed size/);
  });

  it('rejects a .daylio archive whose backup.daylio entry cannot be extracted', async () => {
    const archive = await makeDaylioArchive(await readFile(fixture('daylio-basic.json')));
    // Break the deflate stream: first payload byte after the local header gets block type 11 (reserved)
    const nameLength = archive.readUInt16LE(26);
    const extraLength = archive.readUInt16LE(28);
    archive[30 + nameLength + extraLength] = 0xff;

    await expect(
      importService.importDaylioBackupUpload(archive, 'backup.daylio', userId),
    ).rejects.toThrow('Could not extract backup.daylio from the .daylio archive');
  });
});
