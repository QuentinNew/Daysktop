import { readFile } from 'node:fs/promises';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  DaylioBackup,
  DaylioDayEntry,
  ExportedMedia,
  ExportedMediaGroup,
  ExportedSettings,
  ExportedSong,
} from './daylio-backup.types.js';
import { parseBackupBuffer } from './daylio-archive.js';
import { DaylioImportError } from './import.errors.js';
import { isSafeAudioPath } from '../songs/songs.storage.js';
import { isMediaPattern } from '../media/media-pattern.js';
import { isLanguage } from '../settings/language.js';

type PrismaTx = Prisma.TransactionClient;

const MAX_ENTRIES_PER_DAY = 3;

const MOOD_GROUP_NAMES: Record<number, string> = {
  1: 'Super',
  2: 'Good',
  3: 'Meh',
  4: 'Bad',
  5: 'Horrible',
};

const MOOD_GROUP_COLORS: Record<number, string> = {
  1: '#2ba597',
  2: '#59d068',
  3: '#61bec7',
  4: '#ffad62',
  5: '#e66442',
};

export interface ImportResult {
  groupsImported: number;
  moodsImported: number;
  activitiesImported: number;
  entriesImported: number;
  entriesSkippedExisting: number;
  entriesSkippedCollision: number;
  mediaImported: number;
  songsImported: number;
}

@Injectable()
export class ImportService {
  constructor(private readonly prisma: PrismaService) {}

  async importDaylioBackupFile(
    filePath: string,
    userId: number,
  ): Promise<ImportResult> {
    const buffer = await readFile(filePath);
    return this.importDaylioBackupUpload(buffer, filePath, userId);
  }

  async importDaylioBackupUpload(
    buffer: Buffer,
    fileName: string,
    userId: number,
    replaceEntries = false,
  ): Promise<ImportResult> {
    const backup = await parseBackupBuffer(buffer, fileName);
    return this.importDaylioBackup(backup, userId, replaceEntries);
  }

  async importDaylioBackup(
    backup: DaylioBackup,
    userId: number,
    replaceEntries = false,
  ): Promise<ImportResult> {
    return this.prisma.$transaction(
      async (tx) => {
        const groupIdByDaylioId = await this.importGroups(
          tx,
          backup.tag_groups,
          userId,
        );
        const moodIdByDaylioId = await this.importMoods(tx, backup.customMoods);
        const activityIdByDaylioId = await this.importActivities(
          tx,
          backup.tags,
          userId,
          groupIdByDaylioId,
        );

        const { days, skippedCollision } = groupByDay(backup.dayEntries);

        let entriesImported = 0;
        let entriesSkippedExisting = 0;

        for (const dayEntries of days) {
          const localDate = toLocalDate(dayEntries[0]);

          if (replaceEntries) {
            await tx.entry.deleteMany({ where: { userId, localDate } });
          } else if ((await tx.entry.count({ where: { userId, localDate } })) > 0) {
            entriesSkippedExisting += dayEntries.length;
            continue;
          }

          for (const [position, dayEntry] of dayEntries.entries()) {
            const moodId = moodIdByDaylioId.get(dayEntry.mood);
            if (moodId === undefined) {
              throw new DaylioImportError(
                `dayEntry ${dayEntry.id} references unknown mood id ${dayEntry.mood}`,
              );
            }

            const activityIds = dayEntry.tags.map((tagId) => {
              const activityId = activityIdByDaylioId.get(tagId);
              if (activityId === undefined) {
                throw new DaylioImportError(
                  `dayEntry ${dayEntry.id} references unknown tag id ${tagId}`,
                );
              }
              return activityId;
            });

            await tx.entry.create({
              data: {
                userId,
                localDate,
                position,
                note: dayEntry.note,
                isFavorite: dayEntry.isFavorite,
                moodId,
                activities: { connect: activityIds.map((id) => ({ id })) },
              },
            });
            entriesImported++;
          }
        }

        const mediaImported = await this.importMedia(tx, backup.media, userId);
        await this.importMediaGroups(tx, backup.mediaGroups, userId);
        const songsImported = await this.importSongs(tx, backup.songs, userId);
        await this.importSettings(tx, backup.settings, userId);

        return {
          groupsImported: groupIdByDaylioId.size,
          moodsImported: moodIdByDaylioId.size,
          activitiesImported: activityIdByDaylioId.size,
          entriesImported,
          entriesSkippedExisting,
          entriesSkippedCollision: skippedCollision,
          mediaImported,
          songsImported,
        };
      },
      { timeout: 120_000 },
    );
  }

  private async importMedia(
    tx: PrismaTx,
    media: ExportedMedia[] | undefined,
    userId: number,
  ): Promise<number> {
    if (!media) {
      return 0;
    }

    await tx.media.deleteMany({ where: { userId } });

    for (const item of media) {
      await tx.media.create({
        data: {
          id: item.id,
          userId,
          name: item.name,
          picture: item.picture,
          type: item.type,
          zoom: item.zoom,
          focalX: item.focalX,
          focalY: item.focalY,
          createdAt: item.createdAt,
          months: {
            // Files exported before positions existed keep the order by id.
            create: item.months.map((m) => ({ year: m.year, month: m.month, position: m.position ?? item.id })),
          },
        },
      });
    }

    if (media.length > 0) {
      await tx.$executeRawUnsafe(
        `SELECT setval(pg_get_serial_sequence('media', 'id'), (SELECT COALESCE(MAX(id), 1) FROM media))`,
      );
    }

    return media.length;
  }

  private async importMediaGroups(
    tx: PrismaTx,
    mediaGroups: ExportedMediaGroup[] | undefined,
    userId: number,
  ): Promise<void> {
    if (!mediaGroups) {
      return;
    }

    for (const { name, pattern } of mediaGroups) {
      if (typeof name !== 'string' || !name.trim() || !isMediaPattern(pattern)) {
        throw new DaylioImportError(`Invalid media group "${name}"`);
      }
    }

    await tx.mediaGroup.deleteMany({ where: { userId } });
    await tx.mediaGroup.createMany({
      data: mediaGroups.map(({ name, pattern }) => ({ userId, name, pattern })),
    });
  }

  private async importSongs(
    tx: PrismaTx,
    songs: ExportedSong[] | undefined,
    userId: number,
  ): Promise<number> {
    if (!songs) {
      return 0;
    }

    const usedPaths = new Set<string>();
    for (const item of songs) {
      if (item.audioPath === null) {
        continue;
      }
      if (!isSafeAudioPath(item.audioPath)) {
        throw new DaylioImportError(`Invalid audioPath for song "${item.name}"`);
      }
      if (usedPaths.has(item.audioPath)) {
        throw new DaylioImportError(`Several songs share the audioPath "${item.audioPath}"`);
      }
      usedPaths.add(item.audioPath);
    }

    await tx.song.deleteMany({ where: { userId } });

    for (const item of songs) {
      await tx.song.create({
        data: {
          id: item.id,
          userId,
          name: item.name,
          source: item.source,
          audioPath: item.audioPath,
          picture: item.picture,
          zoom: item.zoom,
          focalX: item.focalX,
          focalY: item.focalY,
          startTime: item.startTime ?? 0,
          months: {
            create: item.months.map((m) => ({ userId, year: m.year, month: m.month })),
          },
        },
      });
    }

    if (songs.length > 0) {
      await tx.$executeRawUnsafe(
        `SELECT setval(pg_get_serial_sequence('songs', 'id'), (SELECT COALESCE(MAX(id), 1) FROM songs))`,
      );
    }

    return songs.length;
  }

  private async importSettings(
    tx: PrismaTx,
    settings: ExportedSettings | undefined,
    userId: number,
  ): Promise<void> {
    const language = settings?.language ?? undefined;
    const musicAutoplay = settings?.musicAutoplay;
    if (language !== undefined && !isLanguage(language)) {
      throw new DaylioImportError(`Unsupported language "${String(language)}"`);
    }
    if (musicAutoplay !== undefined && typeof musicAutoplay !== 'boolean') {
      throw new DaylioImportError(`Invalid musicAutoplay "${String(musicAutoplay)}"`);
    }
    await tx.user.update({ where: { id: userId }, data: { language, musicAutoplay } });
  }

  private async importGroups(
    tx: PrismaTx,
    tagGroups: DaylioBackup['tag_groups'],
    userId: number,
  ): Promise<Map<number, number>> {
    const idByDaylioId = new Map<number, number>();
    for (const tagGroup of tagGroups) {
      const group = await tx.group.upsert({
        where: { daylioId: tagGroup.id },
        update: { name: tagGroup.name, order: tagGroup.order },
        create: {
          daylioId: tagGroup.id,
          name: tagGroup.name,
          order: tagGroup.order,
          userId,
        },
      });
      idByDaylioId.set(tagGroup.id, group.id);
    }
    return idByDaylioId;
  }

  private async importMoods(
    tx: PrismaTx,
    customMoods: DaylioBackup['customMoods'],
  ): Promise<Map<number, number>> {
    const idByDaylioId = new Map<number, number>();
    for (const customMood of customMoods) {
      const name =
        customMood.custom_name || MOOD_GROUP_NAMES[customMood.mood_group_id];
      const color = MOOD_GROUP_COLORS[customMood.mood_group_id] ?? null;
      const mood = await tx.mood.upsert({
        where: { daylioId: customMood.id },
        update: {
          name,
          icon: String(customMood.icon_id),
          moodGroupId: customMood.mood_group_id,
          order: customMood.mood_group_order,
          archived: customMood.state === 1,
          color,
        },
        create: {
          daylioId: customMood.id,
          name,
          icon: String(customMood.icon_id),
          moodGroupId: customMood.mood_group_id,
          order: customMood.mood_group_order,
          archived: customMood.state === 1,
          color,
        },
      });
      idByDaylioId.set(customMood.id, mood.id);
    }
    return idByDaylioId;
  }

  private async importActivities(
    tx: PrismaTx,
    tags: DaylioBackup['tags'],
    userId: number,
    groupIdByDaylioId: Map<number, number>,
  ): Promise<Map<number, number>> {
    const idByDaylioId = new Map<number, number>();
    for (const tag of tags) {
      const groupId = groupIdByDaylioId.get(tag.id_tag_group);
      if (groupId === undefined) {
        throw new DaylioImportError(
          `tag ${tag.id} references unknown tag_group id ${tag.id_tag_group}`,
        );
      }
      const activity = await tx.activity.upsert({
        where: { daylioId: tag.id },
        update: {
          name: tag.name,
          icon: String(tag.icon),
          order: tag.order,
          archived: tag.state === 1,
          groupId,
        },
        create: {
          daylioId: tag.id,
          name: tag.name,
          icon: String(tag.icon),
          order: tag.order,
          archived: tag.state === 1,
          groupId,
          userId,
        },
      });
      idByDaylioId.set(tag.id, activity.id);
    }
    return idByDaylioId;
  }
}

function toLocalDate(dayEntry: DaylioDayEntry): Date {
  return new Date(Date.UTC(dayEntry.year, dayEntry.month, dayEntry.day));
}

function dayKey(dayEntry: DaylioDayEntry): string {
  return `${dayEntry.year}-${dayEntry.month}-${dayEntry.day}`;
}

/** Keeps the earliest entries of each day, in order. */
function groupByDay(dayEntries: DaylioDayEntry[]): {
  days: DaylioDayEntry[][];
  skippedCollision: number;
} {
  const byDay = new Map<string, DaylioDayEntry[]>();
  for (const dayEntry of dayEntries) {
    const key = dayKey(dayEntry);
    const sameDay = byDay.get(key);
    if (sameDay) {
      sameDay.push(dayEntry);
    } else {
      byDay.set(key, [dayEntry]);
    }
  }

  const days = [...byDay.values()].map((entries) =>
    entries.sort((a, b) => a.datetime - b.datetime).slice(0, MAX_ENTRIES_PER_DAY),
  );
  return { days, skippedCollision: dayEntries.length - days.flat().length };
}
