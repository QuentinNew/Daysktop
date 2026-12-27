import { BadRequestException, Body, Controller, Get, Patch, Put } from '@nestjs/common';
import { isLanguage } from './language.js';
import { parseLlmConnection, type LlmConnectionBody } from './llm-connection.js';
import { SettingsService } from './settings.service.js';

interface UpdateSettingsBody {
  language?: unknown;
  musicAutoplay?: unknown;
  extendCalendarToPictures?: unknown;
}

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  async find() {
    return this.settingsService.find();
  }

  @Patch()
  async update(@Body() { language, musicAutoplay, extendCalendarToPictures }: UpdateSettingsBody) {
    if (language !== undefined && !isLanguage(language)) {
      throw new BadRequestException('Invalid language');
    }
    if (musicAutoplay !== undefined && typeof musicAutoplay !== 'boolean') {
      throw new BadRequestException('Invalid musicAutoplay');
    }
    if (extendCalendarToPictures !== undefined && typeof extendCalendarToPictures !== 'boolean') {
      throw new BadRequestException('Invalid extendCalendarToPictures');
    }
    return this.settingsService.update({ language, musicAutoplay, extendCalendarToPictures });
  }

  @Get('llm')
  async findLlm() {
    return this.settingsService.findLlm();
  }

  @Put('llm')
  async updateLlm(@Body() body: LlmConnectionBody) {
    return this.settingsService.updateLlm(parseLlmConnection(body));
  }
}
