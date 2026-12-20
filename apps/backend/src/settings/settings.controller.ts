import { BadRequestException, Body, Controller, Get, Patch } from '@nestjs/common';
import { isLanguage } from './language.js';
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
}
