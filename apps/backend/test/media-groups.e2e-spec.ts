import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { ExportModule } from '../src/export/export.module.js';
import { ExportService } from '../src/export/export.service.js';
import { ImportModule } from '../src/import/import.module.js';
import { ImportService } from '../src/import/import.service.js';
import { MediaModule } from '../src/media/media.module.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const ZELDA = { name: 'Zelda', pattern: 'zelda|hyrule' };

describe('Media groups (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userId: number;
  let otherUserId: number;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, MediaModule, ImportModule, ExportModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await prisma.$executeRawUnsafe('TRUNCATE TABLE "users" RESTART IDENTITY CASCADE');
    userId = (await prisma.user.create({ data: { username: 'default' } })).id;
    otherUserId = (await prisma.user.create({ data: { username: 'other' } })).id;
  });

  const http = () => request(app.getHttpServer());
  const list = async () => (await http().get('/media-groups').expect(200)).body;

  it('creates, updates and deletes a group', async () => {
    const { body: created } = await http().post('/media-groups').send(ZELDA).expect(201);
    expect(created).toMatchObject(ZELDA);
    expect(await list()).toEqual([created]);

    await http().put(`/media-groups/${created.id}`).send({ name: 'Mario', pattern: '^mario' }).expect(200);
    expect(await list()).toEqual([{ ...created, name: 'Mario', pattern: '^mario' }]);

    await http().delete(`/media-groups/${created.id}`).expect(200);
    expect(await list()).toEqual([]);
  });

  it.each([
    { name: ' ', pattern: 'zelda' },
    { name: 'Zelda', pattern: ' ' },
    { name: 'Zelda', pattern: '(' },
    { name: 'Zelda' },
  ])('refuses %j', async (body) => {
    await http().post('/media-groups').send(body).expect(400);
    expect(await prisma.mediaGroup.count()).toBe(0);
  });

  it('does not reach the groups of another user', async () => {
    const { id } = await prisma.mediaGroup.create({ data: { userId: otherUserId, ...ZELDA } });

    expect(await list()).toEqual([]);
    await http().put(`/media-groups/${id}`).send(ZELDA).expect(404);
    await http().delete(`/media-groups/${id}`).expect(404);
    expect(await prisma.mediaGroup.count()).toBe(1);
  });

  describe('backup', () => {
    const groups = () => prisma.mediaGroup.findMany({ where: { userId }, select: { name: true, pattern: true } });

    it('replaces the groups with the exported ones', async () => {
      await prisma.mediaGroup.create({ data: { userId, ...ZELDA } });
      const backup = await app.get(ExportService).exportBackup(userId);
      expect(backup.mediaGroups).toEqual([ZELDA]);

      await prisma.mediaGroup.updateMany({ data: { name: 'Changed' } });
      await app.get(ImportService).importDaylioBackup(backup, userId);
      expect(await groups()).toEqual([ZELDA]);
    });

    it('keeps the groups when the backup has none listed', async () => {
      await prisma.mediaGroup.create({ data: { userId, ...ZELDA } });
      const { mediaGroups: _, ...backup } = await app.get(ExportService).exportBackup(userId);

      await app.get(ImportService).importDaylioBackup(backup, userId);
      expect(await groups()).toEqual([ZELDA]);
    });

    it.each([
      { name: 'Broken', pattern: '(' },
      { name: ' ', pattern: 'broken' },
    ])('refuses %j without changing anything', async (group) => {
      await prisma.mediaGroup.create({ data: { userId, ...ZELDA } });
      const backup = await app.get(ExportService).exportBackup(userId);
      backup.mediaGroups = [group];

      await expect(app.get(ImportService).importDaylioBackup(backup, userId)).rejects.toThrow(`Invalid media group "${group.name}"`);
      expect(await groups()).toEqual([ZELDA]);
    });
  });
});
