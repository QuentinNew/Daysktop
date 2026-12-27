import { Component, input } from '@angular/core';
import { Mood, MoodFace } from '../../atoms/mood/mood';

export interface MoodCount {
  id: number;
  name: string;
  face: MoodFace;
  color: string;
  count: number;
}

@Component({
  selector: 'app-mood-counts',
  imports: [Mood],
  templateUrl: './mood-counts.html',
  styleUrl: './mood-counts.scss',
})
export class MoodCounts {
  readonly moods = input.required<MoodCount[]>();
}
