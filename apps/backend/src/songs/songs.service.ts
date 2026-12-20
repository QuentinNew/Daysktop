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

@Injectable()
export class SongsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, input: SongInput, audio: Buffer) {
    // The file name needs the song id, so the row comes first.
    const created = await this.prisma.song.create({ data: { userId, ...input } });
    const audioPath = audioFileName(created.id, created.name);
    try {
      await saveAudio(audioPath, audio);
    } catch (error) {
      await this.prisma.song.delete({ where: { id: created.id } });
      throw error;
    }
    const song = await this.prisma.song.update({
      where: { id: created.id },
      data: { audioPath },
      include: SONG_INCLUDE,
    });
    return this.withAudioFlag(song);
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
    // The file name follows the song name; a song without audio keeps none.
    const audioPath =
      audio || existing.audioPath ? audioFileName(id, input.name ?? existing.name) : null;
    if (audio && audioPath) {
      await saveAudio(audioPath, audio);
      if (existing.audioPath && existing.audioPath !== audioPath) {
        await removeAudio(existing.audioPath);
      }
    } else if (audioPath && existing.audioPath) {
      await renameAudio(existing.audioPath, audioPath);
    }
    const song = await this.prisma.song.update({
      where: { id },
      data: { ...input, audioPath: audioPath ?? undefined },
      include: SONG_INCLUDE,
    });
    return this.withAudioFlag(song);
  }

  async remove(userId: number, id: number) {
    const song = await this.findOne(userId, id);
    await this.prisma.song.delete({ where: { id } });
    await removeAudio(song.audioPath);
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
