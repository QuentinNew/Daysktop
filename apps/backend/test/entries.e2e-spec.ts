import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { EntriesModule } from '../src/entries/entries.module.js';
import { EntriesService, DUMMY_NOTE } from '../src/entries/entries.service.js';
import { EntriesController } from '../src/entries/entries.controller.js';

describe('Entries (e2e)', () => {
  let prisma: PrismaService;
  let entriesService: EntriesService;
  let controller: EntriesController;
  let userId: number;
  let otherUserId: number;
  let moodId: number;
  let activityId: number;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [PrismaModule, EntriesModule],
    }).compile();

    const app = moduleRef.createNestApplication();
    await app.init();

    prisma = app.get(PrismaService);
    entriesService = app.get(EntriesService);
    controller = app.get(EntriesController);
  });

  beforeEach(async () => {
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "media_months", "media", "entries", "activities", "moods", "groups", "users" RESTART IDENTITY CASCADE',
    );
    const user = await prisma.user.create({ data: { username: 'default' } });
    userId = user.id;
    const otherUser = await prisma.user.create({ data: { username: 'other' } });
    otherUserId = otherUser.id;

    const mood = await prisma.mood.create({ data: { name: 'Happy', moodGroupId: 1 } });
    moodId = mood.id;
    const group = await prisma.group.create({ data: { userId, name: 'Social' } });
    const activity = await prisma.activity.create({ data: { userId, groupId: group.id, name: 'sport' } });
    activityId = activity.id;
  });

  async function createEntry(
    date: string,
    options: { note?: string | null; forUserId?: number; position?: number } = {},
  ) {
    return prisma.entry.create({
      data: {
        userId: options.forUserId ?? userId,
        localDate: new Date(date),
        note: options.note ?? null,
        position: options.position,
        moodId,
        activities: { connect: [{ id: activityId }] },
      },
    });
  }

  describe('findAll', () => {
    beforeEach(async () => {
      await createEntry('2026-08-31', { note: 'Evening', position: 1 });
      await createEntry('2026-08-31', { note: 'Morning', position: 0 });
      await createEntry('2026-09-01', { note: 'Next day' });
    });

    it('returns the latest day first and each day from its earliest entry', async () => {
      const entries = await entriesService.findAll(userId);

      expect(entries.map(({ note }) => note)).toEqual(['Next day', 'Morning', 'Evening']);
    });

    it('returns only the matching entry of a day', async () => {
      const entries = await entriesService.findAll(userId, { keyword: 'evening' });

      expect(entries.map(({ note }) => note)).toEqual(['Evening']);
    });
  });

  describe('clearNotes', () => {
    it('replaces every note of the user with the dummy text and returns the count', async () => {
      await createEntry('2026-08-30', { note: 'Secret day' });
      await createEntry('2026-08-31', { note: null });

      const result = await entriesService.clearNotes(userId);

      expect(result).toEqual({ count: 2 });
      const entries = await prisma.entry.findMany({ where: { userId }, orderBy: { localDate: 'asc' } });
      expect(entries.map((e) => e.note)).toEqual([DUMMY_NOTE, DUMMY_NOTE]);
    });

    it('does not touch entries of other users', async () => {
      await createEntry('2026-08-30', { note: 'Mine' });
      await createEntry('2026-08-30', { note: 'Theirs', forUserId: otherUserId });

      await entriesService.clearNotes(userId);

      const otherEntry = await prisma.entry.findFirstOrThrow({ where: { userId: otherUserId } });
      expect(otherEntry.note).toBe('Theirs');
    });

    it('keeps mood and activity relations intact', async () => {
      await createEntry('2026-08-30', { note: 'Secret day' });

      await entriesService.clearNotes(userId);

      const entry = await prisma.entry.findFirstOrThrow({
        where: { userId },
        include: { mood: true, activities: true },
      });
      expect(entry.note).toBe(DUMMY_NOTE);
      expect(entry.mood?.id).toBe(moodId);
      expect(entry.activities.map((a) => a.id)).toEqual([activityId]);
    });

    it('is exposed as POST clear-notes on the controller', async () => {
      await createEntry('2026-08-30', { note: 'Secret day' });

      const result = await controller.clearNotes();

      expect(result).toEqual({ count: 1 });
      const entry = await prisma.entry.findFirstOrThrow({ where: { userId } });
      expect(entry.note).toBe(DUMMY_NOTE);
    });
  });
});
