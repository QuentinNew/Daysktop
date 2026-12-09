import { Component, computed, input, output } from '@angular/core';
import { Mood, MoodFace } from '../../atoms/mood/mood';

@Component({
  selector: 'app-entry-pill',
  imports: [Mood],
  templateUrl: './entry-pill.html',
  styleUrl: './entry-pill.scss',
})
export class EntryPill {
  readonly date = input.required<Date>();
  readonly face = input.required<MoodFace>();
  readonly color = input('var(--mat-sys-primary)');

  readonly select = output<void>();

  protected readonly label = computed(() =>
    new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
      this.date(),
    ),
  );
}
