import { Component, computed, inject, input, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Mood, MoodFace } from '../../atoms/mood/mood';

export interface MoodGraphPoint {
  /** First and last days of the period. */
  from: Date;
  to: Date;
  /** Average level, from 1 for the best mood to 5, or null without entries. */
  level: number | null;
}

export interface MoodGraphLevel {
  face: MoodFace;
  color: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-mood-graph',
  imports: [Mood, TranslatePipe],
  templateUrl: './mood-graph.html',
  styleUrl: './mood-graph.scss',
})
export class MoodGraph {
  private readonly translate = inject(TranslateService);

  readonly year = input.required<number>();
  readonly points = input.required<MoodGraphPoint[]>();
  /** From the best mood to the worst. */
  readonly levels = input.required<MoodGraphLevel[]>();

  protected readonly months = computed(() => {
    const formatter = new Intl.DateTimeFormat(this.translate.currentLang()!, { month: 'narrow' });
    return Array.from({ length: 12 }, (_, month) => ({
      label: formatter.format(new Date(this.year(), month, 1)),
      x: this.xOf(new Date(this.year(), month, 15)),
    }));
  });

  /** Points with entries, in percentages of the plot. */
  protected readonly marks = computed(() => {
    const language = this.translate.currentLang()!;
    const dates = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long' });
    const score = new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return this.points().flatMap(({ from, to, level }, index) =>
      level === null
        ? []
        : [
            {
              index,
              x: (this.xOf(from) + this.xOf(to)) / 2,
              y: this.yOf(level),
              period: dates.formatRange(from, to),
              score: score.format(this.levels().length + 1 - level),
              level: this.levels()[Math.round(level) - 1],
            },
          ],
    );
  });

  /** The line is cut where there are no entries. */
  protected readonly path = computed(() =>
    this.marks()
      .map(({ index, x, y }, i, marks) => (marks[i - 1]?.index === index - 1 ? `L${x} ${y}` : `M${x} ${y}L${x} ${y}`))
      .join(''),
  );

  protected readonly hoveredIndex = signal<number | null>(null);
  protected readonly hovered = computed(() => this.marks().find(({ index }) => index === this.hoveredIndex()) ?? null);

  protected yOf(level: number): number {
    return ((level - 1) / (this.levels().length - 1)) * 100;
  }

  protected onPointerMove(event: PointerEvent): void {
    const { left, width } = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = ((event.clientX - left) / width) * 100;
    const [closest] = [...this.marks()].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    this.hoveredIndex.set(closest?.index ?? null);
  }

  protected onFocus(): void {
    if (!this.hovered()) {
      this.moveHover(1);
    }
  }

  protected moveHover(step: number): void {
    const marks = this.marks();
    const position = marks.findIndex(({ index }) => index === this.hoveredIndex()) + step;
    this.hoveredIndex.set(marks[Math.min(Math.max(position, 0), marks.length - 1)]?.index ?? null);
  }

  /** Middle of the day, in percentage of the year. */
  private xOf(date: Date): number {
    const start = new Date(this.year(), 0, 1).getTime();
    const end = new Date(this.year() + 1, 0, 1).getTime();
    return ((date.getTime() + DAY_MS / 2 - start) / (end - start)) * 100;
  }
}
