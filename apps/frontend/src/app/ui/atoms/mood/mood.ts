import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

export type MoodFace = 'very-happy' | 'happy' | 'neutral' | 'sad' | 'very-sad';

@Component({
  selector: 'app-mood',
  imports: [TranslatePipe],
  templateUrl: './mood.html',
  styleUrl: './mood.scss',
})
export class Mood {
  readonly face = input.required<MoodFace>();
  readonly color = input('var(--mat-sys-primary)');
  readonly size = input(40);
  readonly label = input<string>();
}
