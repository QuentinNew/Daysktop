import { Picture } from '../../app/pictures/picture.model';

interface Scene {
  width: number;
  height: number;
  sky: string;
  sun: string;
  hills: [string, string];
}

const FOLDER = 'D:\\Photos\\2027-01';

function picture(id: number, takenAt: string): Picture {
  return { id, type: 'IMAGE', takenAt: `${takenAt}:00.000Z`, name: `IMG_${1000 + id}.jpg`, folder: FOLDER };
}

/** January 24 has no entry. */
export const PICTURES: Picture[] = [
  picture(1, '2027-01-16T17:20'),
  picture(2, '2027-01-23T08:15'),
  picture(3, '2027-01-23T09:40'),
  picture(4, '2027-01-23T13:05'),
  picture(5, '2027-01-23T17:50'),
  picture(6, '2027-01-24T10:30'),
  picture(7, '2027-01-24T21:10'),
];

/** What each picture shows, by id. */
export const SCENES: Record<number, Scene> = {
  1: { width: 1600, height: 1200, sky: '#f2a65a', sun: '#ffe8a3', hills: ['#8c4a5b', '#5b3256'] },
  2: { width: 1600, height: 1200, sky: '#f7c6a3', sun: '#fff1c9', hills: ['#7fa99b', '#4d7c73'] },
  3: { width: 1200, height: 1600, sky: '#9ad1e8', sun: '#fff6cf', hills: ['#74b06f', '#3f7d4e'] },
  4: { width: 1600, height: 900, sky: '#6fb7e0', sun: '#fffbe0', hills: ['#8fc07a', '#5a9a5c'] },
  5: { width: 1600, height: 1200, sky: '#d9727a', sun: '#ffd08a', hills: ['#5a4a78', '#3a3357'] },
  6: { width: 1600, height: 1200, sky: '#cfe3ea', sun: '#ffffff', hills: ['#f1f6f8', '#b8cfd8'] },
  7: { width: 1600, height: 900, sky: '#1f2747', sun: '#f3efd2', hills: ['#2f3b63', '#151b33'] },
};
