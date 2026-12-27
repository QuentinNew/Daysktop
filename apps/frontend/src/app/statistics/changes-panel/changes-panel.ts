import { Component, computed, inject, input } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ActivityWithGroup } from '../../activities/activities.service';
import { resolveActivityIcon } from '../../activities/daylio-icon-map';
import { Entry } from '../../entries/entry.model';
import { parseLocalDate } from '../../entries/entry-view-model';
import { TileWithTitle } from '../../ui/layout/tile-with-title/tile-with-title';
import { ActivityLabel } from '../../ui/molecules/activity-label/activity-label';
import { compareWithPreviousYear } from '../year-statistics';

const MAX_CHANGES = 8;

@Component({
  selector: 'app-changes-panel',
  imports: [ActivityLabel, TileWithTitle, TranslatePipe],
  templateUrl: './changes-panel.html',
  styleUrl: './changes-panel.scss',
})
export class ChangesPanel {
  private readonly translate = inject(TranslateService);

  readonly year = input.required<number>();
  readonly entries = input.required<Entry[]>();
  readonly activities = input.required<ActivityWithGroup[]>();

  private readonly comparison = computed(() => compareWithPreviousYear(this.entries(), this.year()));

  protected readonly period = computed(() => {
    const comparison = this.comparison();
    return (
      comparison &&
      new Intl.DateTimeFormat(this.translate.currentLang()!, { day: 'numeric', month: 'long' }).formatRange(
        parseLocalDate(`${this.year()}-${comparison.from}`),
        parseLocalDate(`${this.year()}-${comparison.to}`),
      )
    );
  });

  protected readonly changes = computed(() => {
    const counts = this.comparison()?.counts;
    const changes = this.activities().flatMap(({ id, name, icon }) => {
      const count = counts?.get(id);
      return count ? [{ id, name, icon: resolveActivityIcon(icon), ...count, change: count.current - count.previous }] : [];
    });
    return [
      {
        titleKey: 'wrapped.changes.more',
        activities: changes.filter(({ change }) => change > 0).sort((a, b) => b.change - a.change).slice(0, MAX_CHANGES),
      },
      {
        titleKey: 'wrapped.changes.less',
        activities: changes.filter(({ change }) => change < 0).sort((a, b) => a.change - b.change).slice(0, MAX_CHANGES),
      },
    ];
  });
}
