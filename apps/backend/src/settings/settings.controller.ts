import { BadRequestException, Body, Controller, Get, Patch, Put } from '@nestjs/common';
import { isLanguage } from './language.js';
import { parseLlmConnection, type LlmConnectionBody } from './llm-connection.js';
import { SettingsService } from './settings.service.js';

interface UpdateSettingsBody {
  language?: unknown;
}

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  async find() {
    return this.settingsService.find();
  }

  @Patch()
  async update(@Body() body: UpdateSettingsBody) {
    if (!isLanguage(body.language)) {
      throw new BadRequestException('Invalid language');
    }
    return this.settingsService.updateLanguage(body.language);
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
