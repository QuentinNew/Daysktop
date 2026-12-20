export interface SongMonth {
  id: number;
  year: number;
  month: number;
}

export interface Song {
  id: number;
  name: string;
  source: string;
  picture: string;
  zoom: number;
  focalX: number;
  focalY: number;
  audioPath: string | null;
  /** False when the mp3 referenced by `audioPath` is not on the server (e.g. after an import). */
  hasAudio: boolean;
  createdAt: string;
  updatedAt: string;
  months: SongMonth[];
}
