import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MediaType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

export interface CreateMediaInput {
  name: string;
  picture: string;
  type: MediaType;
  zoom?: number;
  focalX?: number;
  focalY?: number;
}

export interface UpdateMediaInput {
  name?: string;
  picture?: string;
  type?: MediaType;
  zoom?: number;
  focalX?: number;
  focalY?: number;
}

export interface AssignMonthInput {
  year: number;
  month: number;
}

const MEDIA_INCLUDE = {
  months: true,
} as const;

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, input: CreateMediaInput) {
    return this.prisma.media.create({
      data: {
        userId,
        name: input.name,
        picture: input.picture,
        type: input.type,
        zoom: input.zoom,
        focalX: input.focalX,
        focalY: input.focalY,
      },
      include: MEDIA_INCLUDE,
    });
  }

  async findAll(userId: number) {
    return this.prisma.media.findMany({
      where: { userId },
      include: MEDIA_INCLUDE,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(userId: number, id: number) {
    const media = await this.prisma.media.findFirst({
      where: { id, userId },
      include: MEDIA_INCLUDE,
    });
    if (!media) {
      throw new NotFoundException(`Media ${id} not found`);
    }
    return media;
  }

  async update(userId: number, id: number, input: UpdateMediaInput) {
    await this.findOne(userId, id);
    return this.prisma.media.update({
      where: { id },
      data: {
        name: input.name,
        picture: input.picture,
        type: input.type,
        zoom: input.zoom,
        focalX: input.focalX,
        focalY: input.focalY,
      },
      include: MEDIA_INCLUDE,
    });
  }

  async remove(userId: number, id: number) {
    await this.findOne(userId, id);
    await this.prisma.media.delete({ where: { id } });
  }

  async assignMonth(userId: number, id: number, input: AssignMonthInput) {
    await this.findOne(userId, id);
    const last = await this.prisma.mediaMonth.aggregate({
      where: { media: { userId }, year: input.year, month: input.month },
      _max: { position: true },
    });
    await this.prisma.mediaMonth.upsert({
      where: {
        mediaId_year_month: { mediaId: id, year: input.year, month: input.month },
      },
      create: { mediaId: id, year: input.year, month: input.month, position: (last._max.position ?? -1) + 1 },
      update: {},
    });
    return this.findOne(userId, id);
  }

  async reorderMonth(userId: number, year: number, month: number, mediaIds: number[]) {
    await this.prisma.$transaction(async (tx) => {
      const assigned = await tx.mediaMonth.findMany({ where: { media: { userId }, year, month } });
      const ids = new Set(mediaIds);
      if (
        ids.size !== mediaIds.length ||
        ids.size !== assigned.length ||
        !assigned.every(({ mediaId }) => ids.has(mediaId))
      ) {
        throw new BadRequestException('mediaIds must list every media of the month once');
      }
      for (const [position, mediaId] of mediaIds.entries()) {
        await tx.mediaMonth.update({
          where: { mediaId_year_month: { mediaId, year, month } },
          data: { position },
        });
      }
    });
  }

  async unassignMonth(userId: number, id: number, year: number, month: number) {
    await this.findOne(userId, id);
    await this.prisma.mediaMonth.deleteMany({
      where: { mediaId: id, year, month },
    });
    return this.findOne(userId, id);
  }
}
