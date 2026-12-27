import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { finalize, forkJoin, switchMap } from 'rxjs';
import { MediaService } from '../media.service';
import { Media, MediaType } from '../media.model';
import { MediaGroup, groupMedia, mediaMatching, mosaicMedia, parsePattern } from '../media-groups';
import { MediaGroupsService } from '../media-groups.service';
import { MediaSort, MediaSortCriterion, nextMediaSort, sortMedia } from '../media-sort';
import { Tabs } from '../../ui/atoms/tabs/tabs';
import { SearchBar } from '../../ui/atoms/search-bar/search-bar';
import { MediaCard } from '../../ui/atoms/media-card/media-card';
import { MediaMosaicCard } from '../../ui/atoms/media-mosaic-card/media-mosaic-card';
import { Button } from '../../ui/atoms/button/button';
import { Icon, IconName } from '../../ui/atoms/icon/icon';
import { TextField } from '../../ui/atoms/text-field/text-field';
import { Select } from '../../ui/atoms/select/select';
import { Tile } from '../../ui/layout/tile/tile';
import { ImageFramer, ImageFraming } from '../../ui/atoms/image-framer/image-framer';
import { ScrollBar } from '../../ui/atoms/scroll-bar/scroll-bar';
import { openConfirmDialog } from '../../ui/organisms/confirm-dialog/confirm-dialog';

export interface MediaPickerDialogData {
  year: number;
  month: number;
  media?: Media;
}

interface EditingMedia {
  id: number | null;
  name: string;
  type: MediaType;
  picture: string;
  zoom: number;
  focalX: number;
  focalY: number;
  createdAt: string | null;
  updatedAt: string | null;
}

type EditingGroup = Omit<MediaGroup, 'id'> & { id: number | null };

const FILTER_TYPES: (MediaType | null)[] = [null, 'GAME', 'SERIE', 'OTHER'];

const SORT_BUTTONS: { criterion: MediaSortCriterion; icon: IconName }[] = [
  { criterion: 'name', icon: 'sort-a-z' },
  { criterion: 'dateAdded', icon: 'calendar-plus' },
  { criterion: 'lastMonth', icon: 'calendar-check' },
];

@Component({
  selector: 'app-media-picker-dialog',
  imports: [Tabs, SearchBar, MediaCard, MediaMosaicCard, Button, TextField, Tile, ImageFramer, ScrollBar, Select, Icon, MatTooltipModule, TranslatePipe],
  templateUrl: './media-picker-dialog.html',
  styleUrl: './media-picker-dialog.scss',
})
export class MediaPickerDialog {
  private readonly data = inject<MediaPickerDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<MediaPickerDialog, Media | undefined>);
  private readonly mediaService = inject(MediaService);
  private readonly mediaGroupsService = inject(MediaGroupsService);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);

  protected readonly selectedFilter = signal(0);
  protected readonly search = signal('');
  protected readonly sortButtons = SORT_BUTTONS;
  protected readonly sort = signal<MediaSort | null>(null);
  protected readonly media = signal<Media[]>([]);
  private readonly groups = signal<MediaGroup[]>([]);
  protected readonly editing = signal<EditingMedia | null>(null);
  /** The group whose media are listed. */
  protected readonly openedGroup = signal<EditingGroup | null>(null);
  protected readonly busy = signal(false);

  protected readonly editingValid = computed(() => {
    const editing = this.editing();
    return !!editing && editing.name.trim().length > 0 && editing.picture.trim().length > 0;
  });

  protected readonly patternValid = computed(() => parsePattern(this.openedGroup()?.pattern ?? '') !== null);
  protected readonly openedGroupValid = computed(() => this.patternValid() && !!this.openedGroup()?.name.trim());

  /** The groups replace their media, except in a search, a group or the media of a type. */
  protected readonly gridItems = computed(() => {
    const type = FILTER_TYPES[this.selectedFilter()];
    const search = this.search().trim().toLowerCase();
    const openedGroup = this.openedGroup();
    const matchesSearch = ({ name }: { name: string }) => name.toLowerCase().includes(search);

    const { grouped, ungrouped } = groupMedia(this.media(), this.groups());
    const groups =
      type === null && !openedGroup
        ? grouped.filter(({ group }) => matchesSearch(group)).map(({ group, media }) => ({
            key: `group-${group.id}`,
            name: group.name,
            createdAt: media.map(({ createdAt }) => createdAt).sort().at(-1) ?? null,
            months: media.flatMap(({ months }) => months),
            group,
            pictures: mosaicMedia(media),
            media: null,
          }))
        : [];

    const listed = openedGroup
      ? mediaMatching(this.media(), openedGroup.pattern)
      : type === null && !search
        ? ungrouped
        : this.media().filter((item) => type === null || item.type === type);
    const media = listed.filter(matchesSearch).map((item) => ({
      key: `media-${item.id}`,
      name: item.name,
      createdAt: item.createdAt,
      months: item.months,
      group: null,
      pictures: null,
      media: item,
    }));

    return search
      ? [...sortMedia(groups, this.sort()), ...sortMedia(media, this.sort())]
      : sortMedia([...groups, ...media], this.sort());
  });

  protected readonly gridScrollProgress = signal(0);
  protected readonly gridOverflows = signal(false);
  private readonly gridContainer = viewChild<ElementRef<HTMLElement>>('gridContainer');

  constructor() {
    if (this.data.media) {
      this.select(this.data.media);
    }
    forkJoin([this.mediaService.list(), this.mediaGroupsService.list()]).subscribe(([media, groups]) => {
      this.media.set(media);
      this.groups.set(groups);
    });

    effect((onCleanup) => {
      this.gridItems();
      const el = this.gridContainer()?.nativeElement;
      if (!el) {
        this.gridOverflows.set(false);
        return;
      }

      const update = () => this.gridOverflows.set(el.scrollHeight > el.clientHeight);
      update();

      const observer = new ResizeObserver(update);
      observer.observe(el);
      onCleanup(() => observer.disconnect());
    });
  }

  protected onGridScroll(event: Event): void {
    const el = event.target as HTMLElement;
    const maxScroll = el.scrollHeight - el.clientHeight;
    this.gridScrollProgress.set(maxScroll > 0 ? el.scrollTop / maxScroll : 0);
  }

  protected onGridScrollBarChange(progress: number): void {
    const el = this.gridContainer()?.nativeElement;
    if (!el) {
      return;
    }
    el.scrollTop = progress * (el.scrollHeight - el.clientHeight);
    this.gridScrollProgress.set(progress);
  }

  protected toggleSort(criterion: MediaSortCriterion): void {
    this.sort.update((sort) => nextMediaSort(sort, criterion));
  }

  protected selectFilter(filter: number): void {
    this.selectedFilter.set(filter);
    this.openedGroup.set(null);
  }

  protected openGroup(group: EditingGroup): void {
    this.openedGroup.set({ ...group });
    this.editing.set(null);
    this.search.set('');
    this.gridContainer()?.nativeElement.scrollTo({ top: 0 });
  }

  protected startNewGroup(): void {
    this.selectedFilter.set(0);
    this.openGroup({ id: null, name: '', pattern: '' });
  }

  protected closeGroup(): void {
    this.openedGroup.set(null);
    this.editing.set(null);
    this.search.set('');
    this.gridContainer()?.nativeElement.scrollTo({ top: 0 });
  }

  protected updateGroup(changes: Partial<EditingGroup>): void {
    this.openedGroup.update((group) => group && { ...group, ...changes });
  }

  protected saveGroup(): void {
    const group = this.openedGroup();
    if (!group || !this.openedGroupValid() || this.busy()) {
      return;
    }
    const input = { name: group.name, pattern: group.pattern };
    this.busy.set(true);
    (group.id === null ? this.mediaGroupsService.create(input) : this.mediaGroupsService.update(group.id, input))
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe((saved) => {
        this.openedGroup.set(saved);
        this.groups.update((groups) =>
          group.id === null ? [...groups, saved] : groups.map((item) => (item.id === saved.id ? saved : item)),
        );
      });
  }

  protected deleteGroup(id: number, name: string): void {
    openConfirmDialog(this.dialog, {
      title: this.translate.instant('media.groups.deleteTitle'),
      message: this.translate.instant('media.groups.deleteWarning', { name }),
      confirmLabel: this.translate.instant('common.delete'),
      confirmColor: 'error',
    }).subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.mediaGroupsService
        .remove(id)
        .pipe(finalize(() => this.busy.set(false)))
        .subscribe(() => {
          this.groups.update((groups) => groups.filter((group) => group.id !== id));
          this.closeGroup();
        });
    });
  }

  protected select(media: Media): void {
    if (this.editing()?.id === media.id) {
      this.editing.set(null);
      return;
    }
    this.editing.set({
      id: media.id,
      name: media.name,
      type: media.type,
      picture: media.picture,
      zoom: media.zoom,
      focalX: media.focalX,
      focalY: media.focalY,
      createdAt: media.createdAt,
      updatedAt: media.updatedAt,
    });
  }

  protected startNew(type: MediaType): void {
    this.editing.set({
      id: null,
      name: '',
      type,
      picture: '',
      zoom: 1,
      focalX: 50,
      focalY: 50,
      createdAt: null,
      updatedAt: null,
    });
  }

  protected updateName(name: string): void {
    const editing = this.editing();
    if (editing) {
      this.editing.set({ ...editing, name });
    }
  }

  protected updateType(type: MediaType): void {
    const editing = this.editing();
    if (editing) {
      this.editing.set({ ...editing, type });
    }
  }

  protected updatePicture(picture: string): void {
    const editing = this.editing();
    if (editing) {
      this.editing.set({ ...editing, picture, zoom: 1, focalX: 50, focalY: 50 });
    }
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  }

  protected updateFraming(framing: ImageFraming): void {
    const editing = this.editing();
    if (editing) {
      this.editing.set({ ...editing, ...framing });
    }
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected save(): void {
    const editing = this.editing();
    if (!editing || !this.editingValid() || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.persist(editing).pipe(finalize(() => this.busy.set(false))).subscribe((saved) => {
      this.editing.set({
        id: saved.id,
        name: saved.name,
        type: saved.type,
        picture: saved.picture,
        zoom: saved.zoom,
        focalX: saved.focalX,
        focalY: saved.focalY,
        createdAt: saved.createdAt,
        updatedAt: saved.updatedAt,
      });
      this.media.update((media) => {
        const index = media.findIndex((item) => item.id === saved.id);
        return index === -1 ? [...media, saved] : media.map((item) => (item.id === saved.id ? saved : item));
      });
    });
  }

  protected delete(): void {
    const editing = this.editing();
    if (!editing || editing.id === null || this.busy()) {
      return;
    }
    const id = editing.id;
    openConfirmDialog(this.dialog, {
      title: this.translate.instant('media.deleteTitle'),
      message: this.translate.instant('common.deleteWarning', { name: editing.name }),
      confirmLabel: this.translate.instant('common.delete'),
      confirmColor: 'error',
    }).subscribe((confirmed) => {
      if (confirmed) {
        this.remove(id);
      }
    });
  }

  private remove(id: number): void {
    this.busy.set(true);
    this.mediaService.remove(id).pipe(finalize(() => this.busy.set(false))).subscribe(() => {
      this.media.update((media) => media.filter((item) => item.id !== id));
      this.editing.set(null);
    });
  }

  protected confirm(): void {
    const editing = this.editing();
    if (!editing || !this.editingValid() || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.persist(editing)
      .pipe(
        switchMap((saved) => this.mediaService.assignMonth(saved.id, this.data.year, this.data.month)),
        finalize(() => this.busy.set(false)),
      )
      .subscribe((updated) => this.dialogRef.close(updated));
  }

  private persist(editing: EditingMedia) {
    const input = {
      name: editing.name,
      type: editing.type,
      picture: editing.picture,
      zoom: editing.zoom,
      focalX: editing.focalX,
      focalY: editing.focalY,
    };
    return editing.id === null
      ? this.mediaService.create(input)
      : this.mediaService.update(editing.id, input);
  }
}
