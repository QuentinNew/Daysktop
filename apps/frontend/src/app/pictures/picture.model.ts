export interface Picture {
  id: number;
  type: 'IMAGE' | 'VIDEO';
  /** Local time written as if it were UTC. */
  takenAt: string;
  name: string;
  folder: string;
}

export interface PicturesFolder {
  folder: string | null;
  count: number;
}
