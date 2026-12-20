import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

export interface MonthGroup {
  /** Month index, 0 (January) to 11 (December). */
  month: number;
  /** Index of the month's first entry in the displayed list. */
  firstIndex: number;
}

export interface YearGroup {
  year: number;
  months: MonthGroup[];
}

@Component({
  selector: 'app-entries-month-selector',
  imports: [TranslatePipe],
  templateUrl: './entries-month-selector.html',
  styleUrl: './entries-month-selector.scss',
})
export class EntriesMonthSelector {
  private readonly translate = inject(TranslateService);

  readonly groups = input.required<YearGroup[]>();
  /** Index of the entry currently at the top of the list; its month is highlighted. */
  readonly activeIndex = input(0);
  readonly monthSelect = output<number>();

  protected readonly active = computed(() => {
    const index = this.activeIndex();
    let found: { year: number; month: number } | null = null;
    for (const group of this.groups()) {
      for (const month of group.months) {
        if (month.firstIndex <= index) {
          found = { year: group.year, month: month.month };
        }
      }
    }
    return found;
  });

  // Only the viewed year is open, until the viewed year changes; headings can open others meanwhile.
  protected readonly expandedYears = linkedSignal<number | undefined, Set<number>>({
    source: () => this.active()?.year,
    computation: (year) => new Set(year === undefined ? [] : [year]),
  });

  protected toggleYear(year: number): void {
    this.expandedYears.update((years) => {
      const next = new Set(years);
      if (!next.delete(year)) {
        next.add(year);
      }
      return next;
    });
  }

  protected monthLabel(month: number): string {
    return new Date(2000, month, 1).toLocaleDateString(this.translate.currentLang()!, { month: 'long' });
  }
}
