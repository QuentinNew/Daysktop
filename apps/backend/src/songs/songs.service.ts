import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { audioExists, audioFileName, removeAudio, renameAudio, saveAudio } from './songs.storage.js';

export interface SongInput {
  name: string;
  source: string;
  picture: string;
  zoom?: number;
  focalX?: number;
  focalY?: number;
  startTime?: number;
}

export type UpdateSongInput = Partial<SongInput>;

export interface AssignMonthInput {
  year: number;
  month: number;
}

const SONG_INCLUDE = {
  months: true,
} as const;

function ignoreError(): void {
  return undefined;
}

@Injectable()
export class SongsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, input: SongInput, audio: Buffer) {
    const created = await this.prisma.song.create({ data: { userId, ...input } });
    const audioPath = audioFileName(created.id, created.name);
    try {
      await saveAudio(audioPath, audio);
      const song = await this.prisma.song.update({
        where: { id: created.id },
        data: { audioPath },
        include: SONG_INCLUDE,
      });
      return await this.withAudioFlag(song);
    } catch (error) {
      await removeAudio(audioPath).catch(ignoreError);
      await this.prisma.song.delete({ where: { id: created.id } }).catch(ignoreError);
      throw error;
    }
  }

  async findAll(userId: number) {
    const songs = await this.prisma.song.findMany({
      where: { userId },
      include: SONG_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return Promise.all(songs.map((song) => this.withAudioFlag(song)));
  }

  async findOne(userId: number, id: number) {
    const song = await this.prisma.song.findFirst({
      where: { id, userId },
      include: SONG_INCLUDE,
    });
    if (!song) {
      throw new NotFoundException(`Song ${id} not found`);
    }
    return song;
  }

  async findOneWithAudioFlag(userId: number, id: number) {
    return this.withAudioFlag(await this.findOne(userId, id));
  }

  async update(userId: number, id: number, input: UpdateSongInput, audio?: Buffer) {
    const existing = await this.findOne(userId, id);
    const audioPath =
      audio || existing.audioPath ? audioFileName(id, input.name ?? existing.name) : null;
    const renamed = !audio && !!audioPath && !!existing.audioPath && audioPath !== existing.audioPath;
    if (audio && audioPath) {
      await saveAudio(audioPath, audio);
    } else if (renamed && audioPath && existing.audioPath) {
      await renameAudio(existing.audioPath, audioPath);
    }
    let song;
    try {
      song = await this.prisma.song.update({
        where: { id },
        data: { ...input, audioPath: audioPath ?? undefined },
        include: SONG_INCLUDE,
      });
    } catch (error) {
      if (renamed && audioPath && existing.audioPath) {
        await renameAudio(audioPath, existing.audioPath).catch(ignoreError);
      } else if (audio && audioPath && audioPath !== existing.audioPath) {
        await removeAudio(audioPath).catch(ignoreError);
      }
      throw error;
    }
    if (audio && existing.audioPath && existing.audioPath !== audioPath) {
      await removeAudio(existing.audioPath).catch(ignoreError);
    }
    return this.withAudioFlag(song);
  }

  async remove(userId: number, id: number) {
    const song = await this.findOne(userId, id);
    await removeAudio(song.audioPath);
    await this.prisma.song.delete({ where: { id } });
  }

  async assignMonth(userId: number, id: number, input: AssignMonthInput) {
    await this.findOne(userId, id);
    await this.prisma.songMonth.upsert({
      where: { userId_year_month: { userId, year: input.year, month: input.month } },
      create: { songId: id, userId, year: input.year, month: input.month },
      update: { songId: id },
    });
    return this.findOneWithAudioFlag(userId, id);
  }

  async unassignMonth(userId: number, id: number, year: number, month: number) {
    await this.findOne(userId, id);
    await this.prisma.songMonth.deleteMany({ where: { songId: id, userId, year, month } });
    return this.findOneWithAudioFlag(userId, id);
  }

  private async withAudioFlag<T extends { audioPath: string | null }>(song: T) {
    return { ...song, hasAudio: await audioExists(song.audioPath) };
  }
}
