import { Injectable } from '@nestjs/common';
import type { Language } from '@prisma/client';
import type { LlmConnection, LlmConnectionUpdate } from './llm-connection.js';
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

  /** What the settings page may see: the API key itself never leaves the backend. */
  async findLlm() {
    const user = await this.prisma.user.findFirstOrThrow();
    return { baseUrl: user.llmBaseUrl, model: user.llmModel, hasApiKey: user.llmApiKey !== null };
  }

  async updateLlm({ baseUrl, model, apiKey }: LlmConnectionUpdate) {
    const user = await this.prisma.user.findFirstOrThrow();
    await this.prisma.user.update({
      where: { id: user.id },
      data: { llmBaseUrl: baseUrl, llmModel: model, llmApiKey: apiKey },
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
  async resolveLlmConnection({ baseUrl, model, apiKey }: LlmConnectionUpdate): Promise<LlmConnection> {
    const user = await this.prisma.user.findFirstOrThrow();
    return { baseUrl, model, apiKey: apiKey === undefined ? user.llmApiKey : apiKey };
  }
}
