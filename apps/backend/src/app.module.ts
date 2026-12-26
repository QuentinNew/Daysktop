import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ImportModule } from './import/import.module.js';
import { ExportModule } from './export/export.module.js';
import { EntriesModule } from './entries/entries.module.js';
import { ActivitiesModule } from './activities/activities.module.js';
import { MoodsModule } from './moods/moods.module.js';
import { MediaModule } from './media/media.module.js';
import { SongsModule } from './songs/songs.module.js';
import { AiModule } from './ai/ai.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { PicturesModule } from './pictures/pictures.module.js';

@Module({
  imports: [
    PrismaModule,
    ImportModule,
    ExportModule,
    EntriesModule,
    ActivitiesModule,
    MoodsModule,
    MediaModule,
    SongsModule,
    AiModule,
    SettingsModule,
    PicturesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
