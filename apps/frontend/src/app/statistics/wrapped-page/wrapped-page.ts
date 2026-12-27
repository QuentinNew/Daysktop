import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';
import { ActivitiesService } from '../../activities/activities.service';
import { resolveActivityIcon } from '../../activities/daylio-icon-map';
import { EntriesService } from '../../entries/entries.service';
import { MoodsService } from '../../moods/moods.service';
import { Icon } from '../../ui/atoms/icon/icon';
import { TileWithTitle } from '../../ui/layout/tile-with-title/tile-with-title';
import { ActivityLabel } from '../../ui/molecules/activity-label/activity-label';
import { MoodCounts } from '../../ui/molecules/mood-counts/mood-counts';
import { ActivityPicker, ActivityPickerGroup } from '../../ui/organisms/activity-picker/activity-picker';
import { YearMood, YearMoods } from '../../ui/organisms/year-moods/year-moods';
import { countActivities, countMoods, entriesOfYear, entryYears } from '../year-statistics';

@Component({
  selector: 'app-wrapped-page',
  imports: [
    RouterLink,
    Icon,
    TileWithTitle,
    ActivityLabel,
    MoodCounts,
    ActivityPicker,
    YearMoods,
    TranslatePipe,
  ],
  templateUrl: './wrapped-page.html',
  styleUrl: './wrapped-page.scss',
})
export class WrappedPage {
  protected readonly entries = toSignal(inject(EntriesService).list());
  private readonly moods = toSignal(inject(MoodsService).list(), { initialValue: [] });
  private readonly activities = toSignal(inject(ActivitiesService).list({ includeArchived: true }), {
    initialValue: [],
  });

  protected readonly year = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => Number(params.get('year')))),
    { requireSync: true },
  );

  private readonly years = computed(() => entryYears(this.entries() ?? []));
  protected readonly previousYear = computed(() => this.years().find((year) => year < this.year()));
  protected readonly nextYear = computed(() => this.years().filter((year) => year > this.year()).at(-1));

  protected readonly yearEntries = computed(() => entriesOfYear(this.entries() ?? [], this.year()));
  protected readonly moodCounts = computed(() => countMoods(this.moods(), this.yearEntries()));
  protected readonly yearMoods = computed(() =>
    this.yearEntries().flatMap(({ localDate, mood }): YearMood[] =>
      mood
        ? [{ day: localDate.slice(0, 10), name: mood.name, color: mood.color ?? 'var(--mat-sys-primary)' }]
        : [],
    ),
  );

  private readonly activityCounts = computed(() => countActivities(this.yearEntries()));
  protected readonly activityGroups = computed<ActivityPickerGroup[]>(() => {
    const groups = new Map<number, ActivityPickerGroup>();
    for (const { id, name, icon, group } of this.activities()) {
      if (!this.activityCounts().has(id)) {
        continue;
      }
      if (!groups.has(group.id)) {
        groups.set(group.id, { name: group.name, activities: [] });
      }
      groups.get(group.id)!.activities.push({ id, name, icon: resolveActivityIcon(icon) });
    }
    return [...groups.values()];
  });

  private readonly selectedActivityId = signal<number | null>(null);
  /** Null when the selected activity was not logged in the year. */
  protected readonly selectedActivity = computed(() => {
    const activity = this.activityGroups()
      .flatMap(({ activities }) => activities)
      .find(({ id }) => id === this.selectedActivityId());
    return activity ? { ...activity, count: this.activityCounts().get(activity.id)! } : null;
  });

  protected readonly highlightedDays = computed(() => {
    const selected = this.selectedActivity();
    return selected
      ? new Set(
          this.yearEntries()
            .filter(({ activities }) => activities.some(({ id }) => id === selected.id))
            .map(({ localDate }) => localDate.slice(0, 10)),
        )
      : null;
  });

  protected toggleActivity(id: number): void {
    this.selectedActivityId.update((selected) => (selected === id ? null : id));
  }
}
