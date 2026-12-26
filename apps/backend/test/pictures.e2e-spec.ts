import { mkdir, mkdtemp, rename, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { ExportService } from '../src/export/export.service.js';
import { showInFolder } from '../src/pictures/show-in-folder.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

vi.mock('../src/pictures/show-in-folder.js', () => ({ showInFolder: vi.fn() }));

const denied = vi.hoisted(() => ({ path: '' }));
vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<Record<'readdir' | 'stat', (...args: unknown[]) => Promise<unknown>>>();
  const deny =
    (read: (...args: unknown[]) => Promise<unknown>) =>
    async (...args: unknown[]) => {
      if (args[0] === denied.path) {
        throw Object.assign(new Error('Access denied'), { code: 'EACCES' });
      }
      return read(...args);
    };
  return { ...fs, readdir: deny(fs.readdir), stat: deny(fs.stat) };
});

const MODIFIED = new Date(2024, 4, 10, 15, 30);

/** A JPEG with nothing but the date it was taken. */
function jpegTakenAt(date: string): Buffer {
  const tiff = Buffer.alloc(64);
  tiff.write('II*\0', 0, 'latin1');
  tiff.writeUInt32LE(8, 4);
  // First directory: a pointer to the Exif directory.
  tiff.writeUInt16LE(1, 8);
  tiff.writeUInt16LE(0x8769, 10);
  tiff.writeUInt16LE(4, 12);
  tiff.writeUInt32LE(1, 14);
  tiff.writeUInt32LE(26, 18);
  // Exif directory: DateTimeOriginal.
  tiff.writeUInt16LE(1, 26);
  tiff.writeUInt16LE(0x9003, 28);
  tiff.writeUInt16LE(2, 30);
  tiff.writeUInt32LE(20, 32);
  tiff.writeUInt32LE(44, 36);
  tiff.write(`${date}\0`, 44, 'latin1');

  const header = Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 0]);
  header.writeUInt16BE(2 + 6 + tiff.length, 4);
  return Buffer.concat([header, Buffer.from('Exif\0\0', 'latin1'), tiff, Buffer.from([0xff, 0xd9])]);
}

describe('Pictures (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userId: number;
  let folder: string;

  const api = () => request(app.getHttpServer());
  const setFolder = (path: string) => api().put('/api/pictures/folder').send({ folder: path });
  const list = async () => (await api().get('/api/pictures').expect(200)).body;
  const names = async () => (await list()).map(({ name }: { name: string }) => name);

  async function add(path: string, content: Buffer | string = 'content', modified = MODIFIED) {
    const file = join(folder, path);
    await mkdir(join(file, '..'), { recursive: true });
    await writeFile(file, content);
    await utimes(file, modified, modified);
  }

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await prisma.$executeRawUnsafe('TRUNCATE TABLE "users" RESTART IDENTITY CASCADE');
    userId = (await prisma.user.create({ data: { username: 'default' } })).id;
    folder = await mkdtemp(join(tmpdir(), 'daysktop-pictures-'));
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  it('has no folder by default', async () => {
    expect((await api().get('/api/pictures/folder')).body).toEqual({ folder: null, count: 0 });
    expect((await api().post('/api/pictures/rescan').expect(200)).body).toEqual({ folder: null, count: 0 });
    expect(await list()).toEqual([]);
  });

  it('finds the pictures and videos of every subfolder, without hidden and unsupported files', async () => {
    for (const path of ['a.JPG', 'trip/day 1/b.mp4', 'c.heic', 'd.txt', '._a.jpg', '.thumbnails/e.jpg', '$RECYCLE.BIN/f.jpg']) {
      await add(path);
    }

    expect((await setFolder(folder).expect(200)).body).toEqual({ folder, count: 2 });
    expect(await list()).toEqual([
      expect.objectContaining({ name: 'a.JPG', type: 'IMAGE', folder }),
      expect.objectContaining({ name: 'b.mp4', type: 'VIDEO', folder: join(folder, 'trip', 'day 1') }),
    ]);
  });

  it('uses the date taken, then the earliest date of the file, in local time', async () => {
    await add('camera.jpg', jpegTakenAt('2025:12:31 23:59:58'));
    await add('no-date.jpg', jpegTakenAt('0000:00:00 00:00:00'));
    await add('screenshot.png');
    await setFolder(folder);

    expect((await list()).map(({ name, takenAt }: Record<string, string>) => [name, takenAt])).toEqual([
      ['no-date.jpg', '2024-05-10T15:30:00.000Z'],
      ['screenshot.png', '2024-05-10T15:30:00.000Z'],
      ['camera.jpg', '2025-12-31T23:59:58.000Z'],
    ]);
  });

  it('sees new, changed and removed files on rescan only, and keeps the others', async () => {
    await add('kept.jpg');
    await add('changed.jpg');
    await add('removed.jpg');
    await setFolder(folder);
    const kept = (await list()).find(({ name }: { name: string }) => name === 'kept.jpg');

    await add('changed.jpg', jpegTakenAt('2020:01:02 03:04:05'), new Date());
    await rm(join(folder, 'removed.jpg'));
    await add('new.jpg');
    expect(await names()).toEqual(['changed.jpg', 'kept.jpg', 'removed.jpg']);

    expect((await api().post('/api/pictures/rescan')).body.count).toBe(3);
    const pictures = await list();
    expect(pictures.map(({ name }: { name: string }) => name)).toEqual(['changed.jpg', 'kept.jpg', 'new.jpg']);
    expect(pictures[0].takenAt).toBe('2020-01-02T03:04:05.000Z');
    expect(pictures[1]).toEqual(kept);
  });

  it('handles several scans at once', async () => {
    await add('a.jpg');
    const responses = await Promise.all([setFolder(folder), setFolder(folder), api().post('/api/pictures/rescan')]);

    expect(responses.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(await names()).toEqual(['a.jpg']);
  });

  it('keeps the last known pictures when the folder cannot be read', async () => {
    await add('a.jpg');
    await setFolder(folder);
    await rename(folder, `${folder}-moved`);

    await api().post('/api/pictures/rescan').expect(400);
    await setFolder(`${folder}-missing`).expect(400);

    expect((await api().get('/api/pictures/folder')).body).toEqual({ folder, count: 1 });
    await rename(`${folder}-moved`, folder);
  });

  it.each(['trip', 'trip/a.jpg'])('keeps the last known pictures when %s cannot be read', async (path) => {
    await add('trip/a.jpg');
    await add('trip-2/b.jpg');
    await setFolder(folder);
    await rm(join(folder, 'trip-2/b.jpg'));

    denied.path = join(folder, path);
    const { body } = await api().post('/api/pictures/rescan').expect(200);
    denied.path = '';

    expect(body.count).toBe(1);
    expect(await names()).toEqual(['a.jpg']);
  });

  it('reads the dates again in another folder with the same file names', async () => {
    await add('old/a.jpg', jpegTakenAt('2020:01:02 03:04:05'));
    await add('new/a.jpg', jpegTakenAt('2021:01:02 03:04:05'));
    await setFolder(join(folder, 'old'));
    await setFolder(join(folder, 'new'));

    expect(await list()).toEqual([expect.objectContaining({ takenAt: '2021-01-02T03:04:05.000Z' })]);
  });

  it.each([{ folder: 'relative/path' }, { folder: 3 }, {}])('rejects %o', async (body) => {
    await api().put('/api/pictures/folder').send(body).expect(400);
  });

  it('accepts a path pasted with quotes and forgets the pictures when the path is empty', async () => {
    await add('a.jpg');
    expect((await setFolder(` "${folder}" `).expect(200)).body).toEqual({ folder, count: 1 });

    expect((await setFolder(' ').expect(200)).body).toEqual({ folder: null, count: 0 });
    expect(await list()).toEqual([]);
  });

  it('serves the file, in parts for videos', async () => {
    await add('100% été #1/a & b.mp4', '0123456789');
    await setFolder(folder);
    const [{ id }] = await list();

    const response = await api().get(`/api/pictures/${id}/file`).set('Range', 'bytes=2-4').expect(206);
    expect(response.headers['content-type']).toBe('video/mp4');
    expect(response.body.toString()).toBe('234');
  });

  it('answers 404 for an unknown picture and a file removed since the scan', async () => {
    await add('a.jpg');
    await setFolder(folder);
    const [{ id }] = await list();
    await rm(join(folder, 'a.jpg'));

    await api().get(`/api/pictures/${id}/file`).expect(404);
    await api().get(`/api/pictures/${id + 1}/file`).expect(404);
    await api().post(`/api/pictures/${id + 1}/show-in-folder`).expect(404);
  });

  it('shows a picture in its folder', async () => {
    await add('trip/a.jpg');
    await setFolder(folder);
    const [{ id }] = await list();

    await api().post(`/api/pictures/${id}/show-in-folder`).expect(204);
    expect(showInFolder).toHaveBeenCalledExactlyOnceWith(join(folder, 'trip', 'a.jpg'));
  });

  it('leaves the folder and the calendar option out of the export', async () => {
    await setFolder(folder);
    await api().patch('/api/settings').send({ extendCalendarToPictures: true }).expect(200);

    const backup = JSON.stringify(await app.get(ExportService).exportBackup(userId));
    expect(backup).not.toContain('daysktop-pictures-');
    expect(backup).not.toContain('extendCalendarToPictures');
  });
});
