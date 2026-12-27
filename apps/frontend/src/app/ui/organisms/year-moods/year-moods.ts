import { Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export interface YearMood {
  /** As `yyyy-mm-dd`. */
  day: string;
  name: string;
  color: string;
}

export interface HoveredDay {
  /** As `yyyy-mm-dd`. */
  day: string;
  circle: HTMLElement;
}

interface DayCell {
  key: string;
  moods: YearMood[];
  label: string;
  dimmed: boolean;
}

/** Rows and columns to move by. */
const ARROWS: Record<string, [number, number] | undefined> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

function isPreviewable({ moods, dimmed }: DayCell): boolean {
  return moods.length > 0 && !dimmed;
}

@Component({
  selector: 'app-year-moods',
  templateUrl: './year-moods.html',
  styleUrl: './year-moods.scss',
})
export class YearMoods {
  private readonly translate = inject(TranslateService);

  readonly year = input.required<number>();
  readonly moods = input.required<YearMood[]>();
  /** Days as `yyyy-mm-dd`: the others are dimmed. */
  readonly highlightedDays = input<ReadonlySet<string> | null>(null);
  /** Null when the mouse or the focus leaves the circle of a day. Dimmed days are ignored. */
  readonly dayHover = output<HoveredDay | null>();

  protected readonly months = computed(() => {
    const language = this.translate.currentLang()!;
    return MONTHS.map((month) => {
      const date = new Date(2000, month - 1, 1);
      return {
        letter: date.toLocaleDateString(language, { month: 'long' }).charAt(0).toUpperCase(),
        name: date.toLocaleDateString(language, { month: 'long' }),
      };
    });
  });

  protected readonly rows = computed(() => {
    const highlightedDays = this.highlightedDays();
    const moodsByDay = new Map<string, YearMood[]>();
    for (const mood of this.moods()) {
      moodsByDay.set(mood.day, [...(moodsByDay.get(mood.day) ?? []), mood]);
    }

    return DAYS.map((day) => ({
      day,
      cells: MONTHS.map((month): DayCell => {
        const key = [this.year(), month, day].map((part) => String(part).padStart(2, '0')).join('-');
        const moods = moodsByDay.get(key) ?? [];
        return {
          key,
          moods,
          label: moods.map(({ name }) => name).join(', '),
          dimmed: highlightedDays !== null && !highlightedDays.has(key),
        };
      }),
    }));
  });

  protected readonly focusedDay = signal<string | null>(null);
  /** The tab key reaches a single day, and the arrows move to the others. */
  protected readonly tabStop = computed(() => {
    const days = this.rows()
      .flatMap(({ cells }) => cells.filter(isPreviewable))
      .map(({ key }) => key)
      .sort();
    return days.find((day) => day === this.focusedDay()) ?? days[0];
  });

  protected onKeydown(event: KeyboardEvent, row: number, column: number): void {
    const arrow = ARROWS[event.key];
    if (!arrow) {
      return;
    }
    event.preventDefault();
    const rows = this.rows();
    let next: DayCell | undefined;
    do {
      row += arrow[0];
      column += arrow[1];
      next = rows[row]?.cells[column];
    } while (next && !isPreviewable(next));

    if (next) {
      const table = (event.currentTarget as HTMLElement).closest('table')!;
      table.querySelector<HTMLElement>(`[data-day="${next.key}"]`)!.focus();
    }
  }
}
