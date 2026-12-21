import { BadRequestException, Body, Controller, HttpCode, Post } from '@nestjs/common';
import { parseLlmConnection, type LlmConnectionBody } from '../settings/llm-connection.js';
import { SettingsService } from '../settings/settings.service.js';
import { ChatService, type ChatMessage } from './chat.service.js';

interface ChatBody {
  messages?: unknown;
}

function isChatMessage(value: unknown): value is ChatMessage {
  const { role, content } = (value ?? {}) as Partial<Record<keyof ChatMessage, unknown>>;
  return (role === 'user' || role === 'assistant') && typeof content === 'string';
}

function parseMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isChatMessage)) {
    throw new BadRequestException('Invalid messages');
  }
  return value.map(({ role, content }) => ({ role, content }));
}

@Controller('ai')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly settingsService: SettingsService,
  ) {}

  @Post('chat')
  @HttpCode(200)
  async chat(@Body() body: ChatBody) {
    return { text: await this.chatService.reply(parseMessages(body.messages)) };
  }

  @Post('test-connection')
  @HttpCode(204)
  async testConnection(@Body() body: LlmConnectionBody) {
    await this.chatService.testConnection(await this.settingsService.resolveLlmConnection(parseLlmConnection(body)));
  }
}
