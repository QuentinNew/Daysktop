import { Module } from '@nestjs/common';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { SettingsModule } from '../settings/settings.module.js';

@Module({
  imports: [SettingsModule],
  controllers: [AiController, ChatController],
  providers: [AiService, ChatService],
})
export class AiModule {}
