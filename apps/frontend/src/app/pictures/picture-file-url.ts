import { Picture } from './picture.model';

/** The `preview` build replaces this file with `src/preview/picture-file-url.ts`. */
export function pictureFileUrl({ id }: Picture): string {
  return `/api/pictures/${id}/file`;
}
