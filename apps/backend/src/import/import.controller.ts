import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PrismaService } from '../prisma/prisma.service.js';
import { DaylioImportError } from './import.errors.js';
import { ImportService } from './import.service.js';

@Controller('import')
export class ImportController {
  constructor(
    private readonly importService: ImportService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('daylio')
  @UseInterceptors(FileInterceptor('file'))
  async importDaylio(
    @UploadedFile() file?: Express.Multer.File,
    @Body('replaceEntries') replaceEntries?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Missing file upload (field "file")');
    }

    const user = await this.prisma.user.findFirstOrThrow();

    try {
      return await this.importService.importDaylioBackupUpload(
        file.buffer,
        file.originalname,
        user.id,
        replaceEntries === 'true',
      );
    } catch (error) {
      if (error instanceof DaylioImportError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}
