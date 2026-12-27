import { Picture } from '../../app/pictures/picture.model';

interface Scene {
  width: number;
  height: number;
  sky: string;
  sun: string;
  hills: [string, string];
}

function picture(id: number, takenAt: string): Picture {
  return {
    id,
    type: 'IMAGE',
    takenAt: `${takenAt}:00.000Z`,
    name: `IMG_${1000 + id}.jpg`,
    folder: `D:\\Photos\\${takenAt.slice(0, 7)}`,
  };
}

/** January 24 has no entry. */
export const PICTURES: Picture[] = [
  picture(1, '2026-10-03T14:30'),
  picture(2, '2026-10-11T09:10'),
  picture(3, '2026-10-25T15:20'),
  picture(4, '2026-10-25T16:45'),
  picture(5, '2026-10-31T11:15'),
  picture(6, '2026-10-31T17:05'),
  picture(7, '2026-10-31T21:30'),
  picture(8, '2026-11-07T16:10'),
  picture(9, '2026-11-08T10:20'),
  picture(10, '2026-11-14T22:50'),
  picture(11, '2026-11-30T12:25'),
  picture(12, '2026-12-05T17:10'),
  picture(13, '2026-12-10T18:40'),
  picture(14, '2026-12-21T12:35'),
  picture(15, '2026-12-26T10:15'),
  picture(16, '2026-12-26T11:50'),
  picture(17, '2026-12-26T16:20'),
  picture(18, '2026-12-31T23:59'),
  picture(19, '2027-01-16T17:20'),
  picture(20, '2027-01-23T08:15'),
  picture(21, '2027-01-23T09:40'),
  picture(22, '2027-01-23T13:05'),
  picture(23, '2027-01-23T17:50'),
  picture(24, '2027-01-24T10:30'),
  picture(25, '2027-01-24T21:10'),
];

/** What each picture shows, by id. */
export const SCENES: Record<number, Scene> = {
  1: { width: 1600, height: 1200, sky: '#8ecbe8', sun: '#fff4c2', hills: ['#a3b86c', '#6f8a4a'] },
  2: { width: 1600, height: 900, sky: '#bfe0ea', sun: '#fff3cf', hills: ['#8aa86a', '#4f8088'] },
  3: { width: 1600, height: 1200, sky: '#a9d3e6', sun: '#fff0b8', hills: ['#d9853b', '#a8522a'] },
  4: { width: 1200, height: 1600, sky: '#f0b56e', sun: '#ffe6a0', hills: ['#c4622d', '#7d3b26'] },
  5: { width: 1600, height: 900, sky: '#9cc9dd', sun: '#fff6d2', hills: ['#c97b3a', '#6b7f45'] },
  6: { width: 1600, height: 1200, sky: '#e0784f', sun: '#ffd58c', hills: ['#6e4257', '#40283f'] },
  7: { width: 1600, height: 1200, sky: '#2b2440', sun: '#f5b04a', hills: ['#4a3a5e', '#1c1629'] },
  8: { width: 1600, height: 900, sky: '#59636f', sun: '#8e979f', hills: ['#434f4c', '#2a3335'] },
  9: { width: 1200, height: 1600, sky: '#8b969e', sun: '#cfd5d8', hills: ['#6b7a5e', '#48543f'] },
  10: { width: 1600, height: 1200, sky: '#1b2038', sun: '#e9dfb4', hills: ['#3b3350', '#12121f'] },
  11: { width: 1600, height: 1200, sky: '#7dbbe6', sun: '#fdfbe8', hills: ['#b7a983', '#7f7a5c'] },
  12: { width: 1200, height: 1600, sky: '#4a4f7c', sun: '#ffd9a0', hills: ['#3c5a4c', '#1f3630'] },
  13: { width: 1600, height: 900, sky: '#3d4654', sun: '#a9b1b8', hills: ['#6f7a84', '#2b323c'] },
  14: { width: 1600, height: 1200, sky: '#f4d6a8', sun: '#fff2cc', hills: ['#9a8f7a', '#63604f'] },
  15: { width: 1600, height: 1200, sky: '#bcdcf0', sun: '#fffdf0', hills: ['#e3edf0', '#93adb5'] },
  16: { width: 1200, height: 1600, sky: '#93c6ea', sun: '#fffbe3', hills: ['#cfdfdc', '#5f8278'] },
  17: { width: 1600, height: 900, sky: '#e8a08c', sun: '#ffe0b0', hills: ['#a9b4cc', '#5c6688'] },
  18: { width: 1600, height: 1200, sky: '#141a3a', sun: '#ffcf5c', hills: ['#33305c', '#0d1024'] },
  19: { width: 1600, height: 1200, sky: '#f2a65a', sun: '#ffe8a3', hills: ['#8c4a5b', '#5b3256'] },
  20: { width: 1600, height: 1200, sky: '#f7c6a3', sun: '#fff1c9', hills: ['#7fa99b', '#4d7c73'] },
  21: { width: 1200, height: 1600, sky: '#9ad1e8', sun: '#fff6cf', hills: ['#74b06f', '#3f7d4e'] },
  22: { width: 1600, height: 900, sky: '#6fb7e0', sun: '#fffbe0', hills: ['#8fc07a', '#5a9a5c'] },
  23: { width: 1600, height: 1200, sky: '#d9727a', sun: '#ffd08a', hills: ['#5a4a78', '#3a3357'] },
  24: { width: 1600, height: 1200, sky: '#cfe3ea', sun: '#ffffff', hills: ['#f1f6f8', '#b8cfd8'] },
  25: { width: 1600, height: 900, sky: '#1f2747', sun: '#f3efd2', hills: ['#2f3b63', '#151b33'] },
};
