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
  startTime: number;
  audioPath: string | null;
  hasAudio: boolean;
  createdAt: string;
  updatedAt: string;
  months: SongMonth[];
}
