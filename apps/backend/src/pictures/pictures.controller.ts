import { BadRequestException, Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Put, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
import { PicturesService } from './pictures.service.js';

function parseFolder(value: unknown): string | null {
  if (typeof value !== 'string') {
    throw new BadRequestException('Invalid folder');
  }
  // Windows adds quotes with "Copy as path".
  return value.trim().replace(/^"(.*)"$/, '$1') || null;
}

@Controller('pictures')
export class PicturesController {
  constructor(
    private readonly picturesService: PicturesService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  async findAll() {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.picturesService.findAll(user.id);
  }

  @Get('folder')
  async findFolder() {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.picturesService.findFolder(user.id);
  }

  @Put('folder')
  async setFolder(@Body('folder') folder: unknown) {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.picturesService.setFolder(user.id, parseFolder(folder));
  }

  @Post('rescan')
  @HttpCode(200)
  async rescan() {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.picturesService.rescan(user.id);
  }

  @Get(':id/file')
  async file(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const user = await this.prisma.user.findFirstOrThrow();
    const { root, path } = await this.picturesService.findFile(user.id, id);
    res.sendFile(path, { root });
  }

  @Post(':id/show-in-folder')
  @HttpCode(204)
  async showInFolder(@Param('id', ParseIntPipe) id: number) {
    const user = await this.prisma.user.findFirstOrThrow();
    await this.picturesService.showInFolder(user.id, id);
  }
}
