import { BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { MediaGroupInput, MediaGroupsService } from './media-groups.service.js';
import { isMediaPattern } from './media-pattern.js';

interface MediaGroupBody {
  name?: unknown;
  pattern?: unknown;
}

function parseBody({ name, pattern }: MediaGroupBody): MediaGroupInput {
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new BadRequestException('Invalid name');
  }
  if (!isMediaPattern(pattern)) {
    throw new BadRequestException('Invalid pattern');
  }
  return { name, pattern };
}

@Controller('media-groups')
export class MediaGroupsController {
  constructor(
    private readonly mediaGroupsService: MediaGroupsService,
    private readonly prisma: PrismaService,
  ) {}

  @Post()
  async create(@Body() body: MediaGroupBody) {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.mediaGroupsService.create(user.id, parseBody(body));
  }

  @Get()
  async findAll() {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.mediaGroupsService.findAll(user.id);
  }

  @Put(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: MediaGroupBody) {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.mediaGroupsService.update(user.id, id, parseBody(body));
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    const user = await this.prisma.user.findFirstOrThrow();
    await this.mediaGroupsService.remove(user.id, id);
  }
}
