import { Injectable } from '@nestjs/common';
import type { Language } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

const SETTINGS_SELECT = { language: true } as const;

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async find() {
    return this.prisma.user.findFirstOrThrow({ select: SETTINGS_SELECT });
  }

  async updateLanguage(language: Language) {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.prisma.user.update({ where: { id: user.id }, data: { language }, select: SETTINGS_SELECT });
  }
}
