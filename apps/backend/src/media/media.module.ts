import { Module } from '@nestjs/common';
import { MediaController } from './media.controller.js';
import { MediaService } from './media.service.js';
import { MediaGroupsController } from './media-groups.controller.js';
import { MediaGroupsService } from './media-groups.service.js';

@Module({
  controllers: [MediaController, MediaGroupsController],
  providers: [MediaService, MediaGroupsService],
  exports: [MediaService],
})
export class MediaModule {}
