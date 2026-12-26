import { Component, computed, inject, input, output } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MonthPicker } from '../../molecules/month-picker/month-picker';
import { MoodButton, MoodSlice } from '../../molecules/mood-button/mood-button';
import { Icon } from '../../atoms/icon/icon';
import { TextTile } from '../../layout/text-tile/text-tile';
import { MoodFace } from '../../atoms/mood/mood';

export interface CalendarEntry {
  date: Date;
  moodFace: MoodFace;
  moodColor: string;
}

interface DayCell {
  date: Date;
  day: number;
  moods: MoodSlice[];
  dimmed: boolean;
  selected: boolean;
  hasPictures: boolean;
}

export function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const DAYS_PER_WEEK = 7;
const WEEKS_PER_GRID = 6;

@Component({
  selector: 'app-calendar',
  imports: [Icon, MonthPicker, MoodButton, TextTile, TranslatePipe],
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
})
export class Calendar {
  private readonly translate = inject(TranslateService);

  readonly date = input.required<Date>();
  readonly earliest = input.required<Date>();
  readonly latest = input.required<Date>();
  readonly entries = input<CalendarEntry[]>([]);
  readonly highlightedDates = input<ReadonlySet<string> | null>(null);
  readonly selectedDate = input<Date | null>(null);
  /** Days with pictures, as `yyyy-mm-dd`. */
  readonly pictureDates = input<ReadonlySet<string>>(new Set());
  readonly width = input(420);

  readonly dateChange = output<Date>();
  readonly daySelect = output<Date>();

  protected readonly weekdayLabels = computed(() => {
    const monday = new Date(2024, 0, 1);
    const formatter = new Intl.DateTimeFormat(this.translate.currentLang()!, { weekday: 'short' });

    return Array.from({ length: DAYS_PER_WEEK }, (_, i) => {
      const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const label = formatter.format(day);
      return label.charAt(0).toUpperCase() + label.slice(1);
    });
  });

  protected readonly weeks = computed(() => {
    const current = this.date();
    const year = current.getFullYear();
    const month = current.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadingBlanks = (new Date(year, month, 1).getDay() + 6) % 7;

    const highlightedDates = this.highlightedDates();
    const selectedDate = this.selectedDate();
    const cells: (DayCell | null)[] = Array(leadingBlanks).fill(null);

    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(year, month, day);
      const moods = this.entries()
        .filter((e) => this.isSameDay(e.date, cellDate))
        .map((e) => ({ face: e.moodFace, color: e.moodColor }));
      const key = dateKey(cellDate);
      const dimmed = highlightedDates !== null && !highlightedDates.has(key);
      const selected = selectedDate !== null && this.isSameDay(selectedDate, cellDate);
      cells.push({ date: cellDate, day, moods, dimmed, selected, hasPictures: this.pictureDates().has(key) });
    }

    while (cells.length < DAYS_PER_WEEK * WEEKS_PER_GRID) {
      cells.push(null);
    }

    const weeks: (DayCell | null)[][] = [];
    for (let i = 0; i < WEEKS_PER_GRID; i++) {
      weeks.push(cells.slice(i * DAYS_PER_WEEK, (i + 1) * DAYS_PER_WEEK));
    }

    return weeks;
  });

  protected selectDay(date: Date): void {
    this.daySelect.emit(date);
  }

  private isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }
}
