import { Picture } from '../app/pictures/picture.model';
import { SCENES } from './data/pictures';

/** A drawn landscape, so that no photo has to be published. */
export function pictureFileUrl({ id }: Picture): string {
  const { width, height, sky, sun, hills } = SCENES[id];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="${sky}"/>
    <circle cx="70%" cy="30%" r="${height / 10}" fill="${sun}"/>
    <ellipse cx="25%" cy="100%" rx="60%" ry="45%" fill="${hills[0]}"/>
    <ellipse cx="85%" cy="105%" rx="65%" ry="35%" fill="${hills[1]}"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
