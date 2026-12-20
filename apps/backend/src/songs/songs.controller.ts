import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
import { SongsService } from './songs.service.js';
import { audioExists, audioFilePath, MAX_AUDIO_BYTES } from './songs.storage.js';

// Multipart fields all arrive as strings (or are absent).
type SongBody = Record<string, unknown>;

interface AssignMonthBody {
  year?: unknown;
  month?: unknown;
}

const MAX_START_TIME = 24 * 60 * 60;

const AUDIO_UPLOAD = FileInterceptor('audio', {
  limits: { fileSize: MAX_AUDIO_BYTES },
  fileFilter: (_req, file, callback) => {
    if (file.originalname.toLowerCase().endsWith('.mp3')) {
      callback(null, true);
    } else {
      callback(new BadRequestException('Only .mp3 files are accepted'), false);
    }
  },
});

function parseString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BadRequestException(`Invalid ${fieldName}`);
  }
  return value;
}

function parseOptionalString(value: unknown, fieldName: string): string | undefined {
  return value === undefined ? undefined : parseString(value, fieldName);
}

function parseOptionalNumber(value: unknown, fieldName: string, min: number, max: number): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (Number.isNaN(parsed) || parsed < min || parsed > max) {
    throw new BadRequestException(`Invalid ${fieldName}`);
  }
  return parsed;
}

function parseMonthNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new BadRequestException(`Invalid ${fieldName}`);
  }
  return value;
}

function parseMonth(value: unknown): number {
  const month = parseMonthNumber(value, 'month');
  if (month < 1 || month > 12) {
    throw new BadRequestException('Invalid month');
  }
  return month;
}

@Controller('songs')
export class SongsController {
  constructor(
    private readonly songsService: SongsService,
    private readonly prisma: PrismaService,
  ) {}

  @Post()
  @UseInterceptors(AUDIO_UPLOAD)
  async create(@Body() body: SongBody, @UploadedFile() audio?: Express.Multer.File) {
    if (!audio) {
      throw new BadRequestException('Missing audio upload (field "audio")');
    }
    const user = await this.prisma.user.findFirstOrThrow();
    return this.songsService.create(
      user.id,
      {
        name: parseString(body.name, 'name'),
        source: parseString(body.source, 'source'),
        picture: parseString(body.picture, 'picture'),
        zoom: parseOptionalNumber(body.zoom, 'zoom', 1, 4),
        focalX: parseOptionalNumber(body.focalX, 'focalX', 0, 100),
        focalY: parseOptionalNumber(body.focalY, 'focalY', 0, 100),
        startTime: parseOptionalNumber(body.startTime, 'startTime', 0, MAX_START_TIME),
      },
      audio.buffer,
    );
  }

  @Get()
  async findAll() {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.songsService.findAll(user.id);
  }

  @Get(':id/audio')
  async audio(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const user = await this.prisma.user.findFirstOrThrow();
    const song = await this.songsService.findOne(user.id, id);
    if (!song.audioPath || !(await audioExists(song.audioPath))) {
      throw new NotFoundException(`Song ${id} has no audio`);
    }
    // sendFile handles Range requests, which the seek bar relies on.
    res.type('audio/mpeg').sendFile(audioFilePath(song.audioPath));
  }

  @Patch(':id')
  @UseInterceptors(AUDIO_UPLOAD)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: SongBody,
    @UploadedFile() audio?: Express.Multer.File,
  ) {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.songsService.update(
      user.id,
      id,
      {
        name: parseOptionalString(body.name, 'name'),
        source: parseOptionalString(body.source, 'source'),
        picture: parseOptionalString(body.picture, 'picture'),
        zoom: parseOptionalNumber(body.zoom, 'zoom', 1, 4),
        focalX: parseOptionalNumber(body.focalX, 'focalX', 0, 100),
        focalY: parseOptionalNumber(body.focalY, 'focalY', 0, 100),
        startTime: parseOptionalNumber(body.startTime, 'startTime', 0, MAX_START_TIME),
      },
      audio?.buffer,
    );
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    const user = await this.prisma.user.findFirstOrThrow();
    await this.songsService.remove(user.id, id);
  }

  @Post(':id/months')
  async assignMonth(@Param('id', ParseIntPipe) id: number, @Body() body: AssignMonthBody) {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.songsService.assignMonth(user.id, id, {
      year: parseMonthNumber(body.year, 'year'),
      month: parseMonth(body.month),
    });
  }

  @Delete(':id/months/:year/:month')
  async unassignMonth(
    @Param('id', ParseIntPipe) id: number,
    @Param('year', ParseIntPipe) year: number,
    @Param('month', ParseIntPipe) month: number,
  ) {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.songsService.unassignMonth(user.id, id, year, month);
  }
}
