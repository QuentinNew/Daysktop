import { Component, computed, inject, linkedSignal, model, input, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Params, Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ActivitiesService } from '../../activities/activities.service';
import { resolveActivityIcon } from '../../activities/daylio-icon-map';
import { ActivityPicker, ActivityPickerGroup } from '../../ui/organisms/activity-picker/activity-picker';
import { SearchBar } from '../../ui/atoms/search-bar/search-bar';
import { Button } from '../../ui/atoms/button/button';
import { Checkbox } from '../../ui/atoms/checkbox/checkbox';
import { Icon } from '../../ui/atoms/icon/icon';

// The ids of the activities are positive.
const WITH_PICTURES_ID = -1;

export function toSearchQueryParams(keyword: string, activityIds: number[], withPictures: boolean): Params {
  return {
    keyword: keyword.trim() || undefined,
    activities: activityIds.join(',') || undefined,
    pictures: withPictures || undefined,
  };
}

@Component({
  selector: 'app-entry-search-panel',
  imports: [ActivityPicker, SearchBar, Button, Checkbox, Icon, TranslatePipe],
  templateUrl: './entry-search-panel.html',
  styleUrl: './entry-search-panel.scss',
})
export class EntrySearchPanel {
  private readonly router = inject(Router);
  private readonly activitiesService = inject(ActivitiesService);
  private readonly translate = inject(TranslateService);

  /** Height limit of the activity list. */
  readonly maxHeight = input('480px');
  readonly keyword = model('');
  readonly activityIds = model<number[]>([]);
  readonly withPictures = model(false);

  private readonly activities = toSignal(this.activitiesService.list({ includeArchived: true }), {
    initialValue: [],
  });

  protected readonly archivedIds = computed(
    () => new Set(this.activities().filter(({ archived }) => archived).map(({ id }) => id)),
  );

  // Untracked: deselecting the last archived activity must not hide the others.
  protected readonly showArchived = linkedSignal(() => {
    const archivedIds = this.archivedIds();
    return untracked(this.activityIds).some((id) => archivedIds.has(id));
  });

  protected readonly activityGroups = computed<ActivityPickerGroup[]>(() => {
    const groups: ActivityPickerGroup[] = [];
    const groupsById = new Map<number, ActivityPickerGroup>();

    for (const activity of this.activities()) {
      if (activity.archived && !this.showArchived()) {
        continue;
      }
      let group = groupsById.get(activity.group.id);
      if (!group) {
        group = { name: activity.group.name, activities: [] };
        groupsById.set(activity.group.id, group);
        groups.push(group);
      }
      group.activities.push({ id: activity.id, name: activity.name, icon: resolveActivityIcon(activity.icon) });
    }

    groups.push({
      name: this.translate.instant('entries.otherFilters'),
      activities: [{ id: WITH_PICTURES_ID, name: this.translate.instant('entries.withPictures'), icon: 'photo' }],
    });
    return groups;
  });

  protected readonly selectedIds = computed(() =>
    this.withPictures() ? [...this.activityIds(), WITH_PICTURES_ID] : this.activityIds(),
  );

  protected toggle(id: number): void {
    if (id === WITH_PICTURES_ID) {
      this.withPictures.update((withPictures) => !withPictures);
      return;
    }
    this.activityIds.update((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  }

  protected onShowArchivedChange(showArchived: boolean): void {
    this.showArchived.set(showArchived);
    if (!showArchived) {
      this.activityIds.update((ids) => ids.filter((id) => !this.archivedIds().has(id)));
    }
  }

  protected search(): void {
    this.router.navigate(['/search'], {
      queryParams: toSearchQueryParams(this.keyword(), this.activityIds(), this.withPictures()),
    });
  }
}
