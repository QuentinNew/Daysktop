import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ActivityWithGroup } from '../../activities/activities.service';
import { resolveActivityIcon } from '../../activities/daylio-icon-map';
import { Entry } from '../../entries/entry.model';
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
  readonly year = input.required<number>();
  readonly entries = input.required<Entry[]>();
  readonly activities = input.required<ActivityWithGroup[]>();

  protected readonly comparison = computed(() => compareWithPreviousYear(this.entries(), this.year()));

  protected readonly changes = computed(() => {
    const counts = this.comparison();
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
    ].filter(({ activities }) => activities.length > 0);
  });
}
