import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma, User } from '@prisma/client';
import type { LlmConnection, LlmConnectionUpdate } from './llm-connection.js';
import { PrismaService } from '../prisma/prisma.service.js';

const SETTINGS_SELECT = { language: true, musicAutoplay: true, extendCalendarToPictures: true } as const;

/** The key to use for `baseUrl`. The saved one is only for the server it was saved with. */
function resolveApiKey(user: User, { baseUrl, apiKey }: LlmConnectionUpdate): string | null {
  if (apiKey !== undefined || user.llmApiKey === null) {
    return apiKey ?? null;
  }
  if (!user.llmBaseUrl || new URL(user.llmBaseUrl).origin !== new URL(baseUrl).origin) {
    throw new BadRequestException('The saved API key belongs to another server: send apiKey, or null for none');
  }
  return user.llmApiKey;
}

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async find() {
    return this.prisma.user.findFirstOrThrow({ select: SETTINGS_SELECT });
  }

  async update(settings: Pick<Prisma.UserUpdateInput, keyof typeof SETTINGS_SELECT>) {
    const user = await this.prisma.user.findFirstOrThrow();
    return this.prisma.user.update({ where: { id: user.id }, data: settings, select: SETTINGS_SELECT });
  }

  /** What the settings page may see: the API key itself never leaves the backend. */
  async findLlm() {
    const user = await this.prisma.user.findFirstOrThrow();
    return { baseUrl: user.llmBaseUrl, model: user.llmModel, hasApiKey: user.llmApiKey !== null };
  }

  async updateLlm(update: LlmConnectionUpdate) {
    const user = await this.prisma.user.findFirstOrThrow();
    await this.prisma.user.update({
      where: { id: user.id },
      data: { llmBaseUrl: update.baseUrl, llmModel: update.model, llmApiKey: resolveApiKey(user, update) },
    });
    return this.findLlm();
  }

  async getLlmConnection(): Promise<LlmConnection | null> {
    const user = await this.prisma.user.findFirstOrThrow();
    if (!user.llmBaseUrl || !user.llmModel) {
      return null;
    }
    return { baseUrl: user.llmBaseUrl, model: user.llmModel, apiKey: user.llmApiKey };
  }

  /** Completes unsaved settings with the saved API key when they do not change it. */
  async resolveLlmConnection(update: LlmConnectionUpdate): Promise<LlmConnection> {
    const user = await this.prisma.user.findFirstOrThrow();
    return { ...update, apiKey: resolveApiKey(user, update) };
  }
}
