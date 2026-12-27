import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface MediaGroupInput {
  name: string;
  pattern: string;
}

@Injectable()
export class MediaGroupsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, { name, pattern }: MediaGroupInput) {
    return this.prisma.mediaGroup.create({ data: { userId, name, pattern } });
  }

  async findAll(userId: number) {
    return this.prisma.mediaGroup.findMany({ where: { userId }, orderBy: { id: 'asc' } });
  }

  async update(userId: number, id: number, { name, pattern }: MediaGroupInput) {
    await this.checkExists(userId, id);
    return this.prisma.mediaGroup.update({ where: { id }, data: { name, pattern } });
  }

  async remove(userId: number, id: number) {
    await this.checkExists(userId, id);
    await this.prisma.mediaGroup.delete({ where: { id } });
  }

  private async checkExists(userId: number, id: number) {
    if ((await this.prisma.mediaGroup.count({ where: { id, userId } })) === 0) {
      throw new NotFoundException(`Media group ${id} not found`);
    }
  }
}
