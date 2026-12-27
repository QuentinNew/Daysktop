import { CdkConnectedOverlay, ConnectedPosition } from '@angular/cdk/overlay';
import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Subject, map, of, switchMap, timer } from 'rxjs';
import { ActivitiesService } from '../../activities/activities.service';
import { resolveActivityIcon } from '../../activities/daylio-icon-map';
import { EntriesService } from '../../entries/entries.service';
import { MOOD_GROUP_FACES, toEntryViewModel } from '../../entries/entry-view-model';
import { MediaGroupsService } from '../../media/media-groups.service';
import { MediaService } from '../../media/media.service';
import { MoodsService } from '../../moods/moods.service';
import { SongsService } from '../../songs/songs.service';
import { Checkbox } from '../../ui/atoms/checkbox/checkbox';
import { Icon } from '../../ui/atoms/icon/icon';
import { ScrollBar } from '../../ui/atoms/scroll-bar/scroll-bar';
import { Tabs } from '../../ui/atoms/tabs/tabs';
import { TileWithTitle } from '../../ui/layout/tile-with-title/tile-with-title';
import { ActivityLabel } from '../../ui/molecules/activity-label/activity-label';
import { MoodCounts } from '../../ui/molecules/mood-counts/mood-counts';
import { ActivityPicker, ActivityPickerGroup } from '../../ui/organisms/activity-picker/activity-picker';
import { Entry as EntryOrganism } from '../../ui/organisms/entry/entry';
import { MoodGraph } from '../../ui/organisms/mood-graph/mood-graph';
import { HoveredDay, YearMood, YearMoods } from '../../ui/organisms/year-moods/year-moods';
import { ChangesPanel } from '../changes-panel/changes-panel';
import { MediaPanel } from '../media-panel/media-panel';
import { SongsPanel } from '../songs-panel/songs-panel';
import {
  bestAndWorstActivities,
  countActivities,
  countMoods,
  entriesOfYear,
  entryYears,
  mediaOfYear,
  songsOfYear,
  weeklyMoods,
} from '../year-statistics';

const PREVIEW_DELAY_MS = 200;

@Component({
  selector: 'app-wrapped-page',
  imports: [
    CdkConnectedOverlay,
    RouterLink,
    EntryOrganism,
    Checkbox,
    Icon,
    ScrollBar,
    Tabs,
    ChangesPanel,
    MediaPanel,
    MoodGraph,
    SongsPanel,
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
  protected readonly activities = toSignal(inject(ActivitiesService).list({ includeArchived: true }), {
    initialValue: [],
  });

  private readonly media = toSignal(inject(MediaService).list(), { initialValue: [] });
  private readonly mediaGroups = toSignal(inject(MediaGroupsService).list(), { initialValue: [] });
  private readonly allSongs = toSignal(inject(SongsService).list(), { initialValue: [] });

  protected readonly selectedTab = signal(0);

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

  protected readonly hoveredDay$ = new Subject<HoveredDay | null>();
  protected readonly previewedDay = toSignal(
    this.hoveredDay$.pipe(
      switchMap((hovered) => (hovered ? timer(PREVIEW_DELAY_MS).pipe(map(() => hovered)) : of(null))),
    ),
    { initialValue: null },
  );
  protected readonly previewedEntries = computed(() =>
    this.yearEntries()
      .filter(({ localDate }) => localDate.slice(0, 10) === this.previewedDay()?.day)
      .map(toEntryViewModel),
  );
  private readonly entryPreview = viewChild<ElementRef<HTMLElement>>('entryPreview');
  // Above the circle, or below it without enough room.
  protected readonly previewPositions: ConnectedPosition[] = [
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom' },
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top' },
  ];

  private readonly activityCounts = computed(() => countActivities(this.yearEntries()));
  private readonly yearActivities = computed(() =>
    this.activities()
      .filter(({ id }) => this.activityCounts().has(id))
      .map((activity) => ({
        ...activity,
        icon: resolveActivityIcon(activity.icon),
        count: this.activityCounts().get(activity.id)!,
      })),
  );

  protected readonly hasArchived = computed(() => this.yearActivities().some(({ archived }) => archived));
  protected readonly showArchived = signal(false);
  protected readonly activityGroups = computed<ActivityPickerGroup[]>(() => {
    const groups = new Map<number, ActivityPickerGroup>();
    for (const { id, name, icon, archived, group } of this.yearActivities()) {
      if (archived && !this.showArchived()) {
        continue;
      }
      if (!groups.has(group.id)) {
        groups.set(group.id, { name: group.name, activities: [] });
      }
      groups.get(group.id)!.activities.push({ id, name, icon });
    }
    return [...groups.values()];
  });

  protected readonly topActivities = computed(() =>
    [...this.yearActivities()].sort((a, b) => b.count - a.count),
  );
  protected readonly topScrollProgress = signal(0);
  private readonly topList = viewChild<ElementRef<HTMLElement>>('topList');

  protected readonly moodActivities = computed(() => {
    const { best, worst } = bestAndWorstActivities(this.yearEntries());
    const activities = new Map(this.yearActivities().map((activity) => [activity.id, activity]));
    return [
      { titleKey: 'wrapped.bestDays', activities: best.flatMap((id) => activities.get(id) ?? []) },
      { titleKey: 'wrapped.worstDays', activities: worst.flatMap((id) => activities.get(id) ?? []) },
    ].filter(({ activities }) => activities.length > 0);
  });

  protected readonly weeklyMoods = computed(() => weeklyMoods(this.yearEntries(), this.year()));
  protected readonly moodLevels = computed(() =>
    Object.entries(MOOD_GROUP_FACES).map(([group, face]) => ({
      face,
      color: this.moods().find(({ moodGroupId }) => moodGroupId === Number(group))?.color ?? 'var(--mat-sys-primary)',
    })),
  );

  protected readonly games = computed(() => mediaOfYear(this.media(), this.mediaGroups(), 'GAME', this.year()));
  protected readonly series = computed(() => mediaOfYear(this.media(), this.mediaGroups(), 'SERIE', this.year()));
  protected readonly songs = computed(() => songsOfYear(this.allSongs(), this.year()));

  private readonly selectedActivityId = signal<number | null>(null);
  /** Null when the selected activity was not logged in the year. */
  protected readonly selectedActivity = computed(
    () => this.yearActivities().find(({ id }) => id === this.selectedActivityId()) ?? null,
  );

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

  /** These can remove or dim the circle without the mouse leaving it. */
  private readonly closePreview = effect(() => {
    this.year();
    this.selectedTab();
    this.highlightedDays();
    this.hoveredDay$.next(null);
  });

  protected selectTab(tab: number): void {
    if (tab !== this.selectedTab()) {
      this.selectedTab.set(tab);
      this.topScrollProgress.set(0);
    }
  }

  /** The mouse can't reach the preview: the wheel scrolls it from the circle. */
  protected scrollPreview(event: WheelEvent): void {
    const el = this.entryPreview()?.nativeElement;
    if (el && el.scrollHeight > el.clientHeight) {
      event.preventDefault();
      el.scrollBy({ top: event.deltaY });
    }
  }

  protected onTopScroll(): void {
    const el = this.topList()!.nativeElement;
    const maxScroll = el.scrollHeight - el.clientHeight;
    this.topScrollProgress.set(maxScroll > 0 ? el.scrollTop / maxScroll : 0);
  }

  protected onTopScrollBarChange(progress: number): void {
    const el = this.topList()!.nativeElement;
    el.scrollTop = progress * (el.scrollHeight - el.clientHeight);
    this.topScrollProgress.set(progress);
  }

  protected onShowArchivedChange(showArchived: boolean): void {
    this.showArchived.set(showArchived);
    if (!showArchived && this.activities().find(({ id }) => id === this.selectedActivityId())?.archived) {
      this.selectedActivityId.set(null);
    }
  }

  protected toggleActivity(id: number): void {
    this.selectedActivityId.update((selected) => (selected === id ? null : id));
  }
}
