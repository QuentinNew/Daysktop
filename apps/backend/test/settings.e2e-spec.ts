import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { ExportService } from '../src/export/export.service.js';
import { ImportService } from '../src/import/import.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Settings (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userId: number;

  const api = () => request(app.getHttpServer());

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
  });

  it('autoplays the music and keeps the months of the journal by default', async () => {
    expect((await api().get('/api/settings')).body).toEqual({
      language: null,
      musicAutoplay: true,
      extendCalendarToPictures: false,
    });
  });

  it('saves each setting without changing the others', async () => {
    await api().patch('/api/settings').send({ language: 'fr' }).expect(200);
    await api().patch('/api/settings').send({ extendCalendarToPictures: true }).expect(200);
    await api().patch('/api/settings').send({ musicAutoplay: false }).expect(200);

    expect((await api().get('/api/settings')).body).toEqual({
      language: 'fr',
      musicAutoplay: false,
      extendCalendarToPictures: true,
    });
  });

  it.each([
    { language: 'de' },
    { language: null },
    { musicAutoplay: 'false' },
    { musicAutoplay: null },
    { extendCalendarToPictures: 'true' },
  ])('rejects %o', async (body) => {
    await api().patch('/api/settings').send(body).expect(400);
  });

  it('restores musicAutoplay from a backup, and keeps it when the backup has none', async () => {
    const importService = app.get(ImportService);
    await api().patch('/api/settings').send({ musicAutoplay: false });
    const backup = await app.get(ExportService).exportBackup(userId);
    await api().patch('/api/settings').send({ musicAutoplay: true });

    await importService.importDaylioBackup({ ...backup, settings: { language: 'fr' } }, userId);
    expect((await api().get('/api/settings')).body).toMatchObject({ language: 'fr', musicAutoplay: true });

    await importService.importDaylioBackup(backup, userId);
    expect((await api().get('/api/settings')).body).toMatchObject({ language: 'fr', musicAutoplay: false });
  });
});
