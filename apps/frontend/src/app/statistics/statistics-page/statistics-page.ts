import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { EntriesService } from '../../entries/entries.service';
import { MoodsService } from '../../moods/moods.service';
import { TileWithTitle } from '../../ui/layout/tile-with-title/tile-with-title';
import { MoodCounts } from '../../ui/molecules/mood-counts/mood-counts';
import { countMoods, entriesOfYear, entryYears } from '../year-statistics';

@Component({
  selector: 'app-statistics-page',
  imports: [RouterLink, TileWithTitle, MoodCounts, TranslatePipe],
  templateUrl: './statistics-page.html',
  styleUrl: './statistics-page.scss',
})
export class StatisticsPage {
  protected readonly entries = toSignal(inject(EntriesService).list());
  private readonly moods = toSignal(inject(MoodsService).list(), { initialValue: [] });

  protected readonly years = computed(() => {
    const entries = this.entries() ?? [];
    return entryYears(entries).map((year) => ({
      year,
      moods: countMoods(this.moods(), entriesOfYear(entries, year)),
    }));
  });
}
