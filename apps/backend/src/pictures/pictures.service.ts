import { basename, dirname, isAbsolute, join, sep } from 'node:path';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { addTakenAt, findPictureFiles } from './picture-files.js';
import { showInFolder } from './show-in-folder.js';

@Injectable()
export class PicturesService {
  private lastScan: Promise<unknown> = Promise.resolve();

  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: number) {
    const { picturesFolder, pictures } = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { pictures: { orderBy: [{ takenAt: 'asc' }, { path: 'asc' }] } },
    });
    return pictures.map(({ id, type, takenAt, path }) => ({
      id,
      type,
      takenAt,
      name: basename(path),
      folder: dirname(join(picturesFolder!, path)),
    }));
  }

  async findFolder(userId: number) {
    const { picturesFolder, _count } = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { _count: { select: { pictures: true } } },
    });
    return { folder: picturesFolder, count: _count.pictures };
  }

  async findFile(userId: number, id: number) {
    const picture = await this.prisma.picture.findFirst({ where: { id, userId }, include: { user: true } });
    if (!picture) {
      throw new NotFoundException(`Picture ${id} not found`);
    }
    return { root: picture.user.picturesFolder!, path: picture.path };
  }

  async showInFolder(userId: number, id: number) {
    const { root, path } = await this.findFile(userId, id);
    showInFolder(join(root, path));
  }

  async setFolder(userId: number, folder: string | null) {
    if (folder !== null && !isAbsolute(folder)) {
      throw new BadRequestException('The folder must be an absolute path');
    }
    return this.afterLastScan(() => this.saveScan(userId, folder));
  }

  async rescan(userId: number) {
    return this.afterLastScan(async () => {
      const { folder } = await this.findFolder(userId);
      return this.saveScan(userId, folder);
    });
  }

  /** Two scans at once would save the same pictures twice. */
  private afterLastScan<T>(scan: () => Promise<T>): Promise<T> {
    const result = this.lastScan.then(scan);
    this.lastScan = result.catch(() => undefined);
    return result;
  }

  private async saveScan(userId: number, folder: string | null) {
    const { files, unreadable } = folder === null ? { files: [], unreadable: [] } : await this.findFiles(folder);
    const { picturesFolder, pictures } = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { pictures: true },
    });
    // In another folder, the same path is another picture.
    const known = picturesFolder === folder ? pictures : [];
    const modifiedAtByPath = new Map(files.map(({ path, stats }) => [path, stats.mtime.getTime()]));
    const kept = known.filter(
      ({ path, modifiedAt }) =>
        modifiedAtByPath.get(path) === modifiedAt.getTime() ||
        unreadable.some((unreadablePath) => path === unreadablePath || path.startsWith(unreadablePath + sep)),
    );
    const keptPaths = new Set(kept.map(({ path }) => path));
    const added = await addTakenAt(
      folder ?? '',
      files.filter(({ path }) => !keptPaths.has(path)),
    );
    const removedIds = pictures.filter(({ path }) => !keptPaths.has(path)).map(({ id }) => id);

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { picturesFolder: folder } }),
      // `deleteMany` has a limit on the number of ids.
      this.prisma.$executeRaw`DELETE FROM "pictures" WHERE "id" = ANY(${removedIds})`,
      this.prisma.picture.createMany({
        data: added.map(({ path, type, takenAt, stats }) => ({ userId, path, type, takenAt, modifiedAt: stats.mtime })),
      }),
    ]);
    return this.findFolder(userId);
  }

  private async findFiles(folder: string) {
    try {
      return await findPictureFiles(folder);
    } catch {
      throw new BadRequestException(`Cannot read the folder ${folder}`);
    }
  }
}
