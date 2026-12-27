export interface DaylioTagGroup {
  id: number;
  name: string;
  order: number;
}

export interface DaylioTag {
  id: number;
  name: string;
  icon: number;
  order: number;
  state: number;
  id_tag_group: number;
}

export interface DaylioCustomMood {
  id: number;
  custom_name: string;
  mood_group_id: number;
  mood_group_order: number;
  icon_id: number;
  state: number;
}

export interface DaylioDayEntry {
  id: number;
  month: number;
  day: number;
  year: number;
  datetime: number;
  mood: number;
  note: string;
  tags: number[];
  isFavorite: boolean;
}

export interface ExportedMonth {
  year: number;
  month: number;
}

export interface ExportedMediaMonth extends ExportedMonth {
  position?: number;
}

export interface ExportedMedia {
  id: number;
  name: string;
  picture: string;
  type: 'GAME' | 'SERIE' | 'OTHER';
  zoom: number;
  focalX: number;
  focalY: number;
  createdAt?: string;
  months: ExportedMediaMonth[];
}

export interface ExportedMediaGroup {
  name: string;
  pattern: string;
}

export interface ExportedSong {
  id: number;
  name: string;
  source: string;
  audioPath: string | null;
  picture: string;
  zoom: number;
  focalX: number;
  focalY: number;
  startTime?: number;
  months: ExportedMonth[];
}

export interface ExportedSettings {
  language: 'en' | 'fr' | null;
  musicAutoplay?: boolean;
}

export interface DaylioBackup {
  tag_groups: DaylioTagGroup[];
  tags: DaylioTag[];
  customMoods: DaylioCustomMood[];
  dayEntries: DaylioDayEntry[];
  media?: ExportedMedia[];
  mediaGroups?: ExportedMediaGroup[];
  songs?: ExportedSong[];
  settings?: ExportedSettings;
}
