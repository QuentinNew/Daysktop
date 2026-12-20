import { Component, ElementRef, OnDestroy, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SongsService, songAudioUrl } from '../songs.service';
import { Song } from '../song.model';
import { readMp3Title } from '../mp3-title';
import { SearchBar } from '../../ui/atoms/search-bar/search-bar';
import { MediaCard } from '../../ui/atoms/media-card/media-card';
import { Button } from '../../ui/atoms/button/button';
import { TextField } from '../../ui/atoms/text-field/text-field';
import { Tile } from '../../ui/layout/tile/tile';
import { ImageFramer, ImageFraming } from '../../ui/atoms/image-framer/image-framer';
import { ScrollBar } from '../../ui/atoms/scroll-bar/scroll-bar';
import { Icon } from '../../ui/atoms/icon/icon';
import { FileUploader } from '../../ui/atoms/file-uploader/file-uploader';
import { openConfirmDialog } from '../../ui/organisms/confirm-dialog/confirm-dialog';

export interface SongPickerDialogData {
  year: number;
  month: number;
  songId?: number;
  assigned?: boolean;
}

interface EditingSong {
  id: number | null;
  name: string;
  source: string;
  picture: string;
  zoom: number;
  focalX: number;
  focalY: number;
  startTime: number;
  audio: File | null;
  hasAudio: boolean;
}

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_START_SECONDS = 24 * 60 * 60;

@Component({
  selector: 'app-song-picker-dialog',
  imports: [SearchBar, MediaCard, Button, TextField, Tile, ImageFramer, ScrollBar, FileUploader, Icon, TranslatePipe],
  templateUrl: './song-picker-dialog.html',
  styleUrl: './song-picker-dialog.scss',
})
export class SongPickerDialog implements OnDestroy {
  protected readonly data = inject<SongPickerDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<SongPickerDialog, boolean>);
  private readonly songsService = inject(SongsService);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);

  protected readonly search = signal('');
  protected readonly songs = signal<Song[]>([]);
  protected readonly editing = signal<EditingSong | null>(null);
  protected readonly busy = signal(false);
  /** Translation key. */
  protected readonly audioError = signal('');

  protected readonly editingValid = computed(() => {
    const editing = this.editing();
    return (
      !!editing &&
      editing.name.trim().length > 0 &&
      editing.source.trim().length > 0 &&
      editing.picture.trim().length > 0 &&
      (editing.hasAudio || editing.audio !== null)
    );
  });

  protected readonly canRemoveFromMonth = computed(
    () => !!this.data.assigned && this.editing()?.id === this.data.songId,
  );

  protected readonly filteredSongs = computed(() => {
    const search = this.search().trim().toLowerCase();
    return this.songs().filter(
      (item) => item.name.toLowerCase().includes(search) || item.source.toLowerCase().includes(search),
    );
  });

  protected readonly gridScrollProgress = signal(0);
  protected readonly gridOverflows = signal(false);
  private readonly gridContainer = viewChild<ElementRef<HTMLElement>>('gridContainer');

  private readonly preview = new Audio();
  protected readonly previewPlaying = signal(false);
  protected readonly previewTime = signal(0);
  protected readonly previewDuration = signal(0);
  protected readonly previewProgress = computed(() =>
    this.previewDuration() > 0 ? this.previewTime() / this.previewDuration() : 0,
  );
  private readonly previewSource = computed(() => {
    const editing = this.editing();
    if (editing?.audio) {
      return editing.audio;
    }
    return editing?.id != null && editing.hasAudio ? editing.id : null;
  });
  private readonly songsById = computed(() => new Map(this.songs().map((song) => [song.id, song])));
  protected readonly canPreview = computed(() => this.previewSource() !== null);

  constructor() {
    this.preview.addEventListener('timeupdate', () => this.previewTime.set(this.preview.currentTime));
    this.preview.addEventListener('loadedmetadata', () => this.previewDuration.set(this.preview.duration));
    this.preview.addEventListener('play', () => this.previewPlaying.set(true));
    this.preview.addEventListener('pause', () => this.previewPlaying.set(false));

    effect((onCleanup) => {
      const source = this.previewSource();
      untracked(() => {
        this.preview.pause();
        this.previewTime.set(0);
        this.previewDuration.set(0);
        if (source === null) {
          this.preview.removeAttribute('src');
          return;
        }
        let objectUrl: string | null = null;
        if (source instanceof File) {
          objectUrl = URL.createObjectURL(source);
          this.preview.src = objectUrl;
        } else {
          const song = this.songsById().get(source);
          this.preview.src = song ? songAudioUrl(song) : '';
        }
        this.preview.currentTime = this.editing()?.startTime ?? 0;
        onCleanup(() => objectUrl && URL.revokeObjectURL(objectUrl));
      });
    });

    effect(() => {
      this.dialogRef.disableClose = this.busy();
    });

    this.songsService.list().subscribe((songs) => {
      this.songs.set(songs);
      const preselected = songs.find((item) => item.id === this.data.songId);
      if (preselected && !this.editing()) {
        this.select(preselected);
      }
    });

    effect((onCleanup) => {
      this.filteredSongs();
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

  ngOnDestroy(): void {
    this.preview.pause();
    this.preview.removeAttribute('src');
  }

  protected togglePreview(): void {
    if (this.preview.paused) {
      void this.preview.play();
    } else {
      this.preview.pause();
    }
  }

  protected seekPreview(progress: number): void {
    const seconds = progress * this.previewDuration();
    this.preview.currentTime = seconds;
    this.previewTime.set(seconds);
  }

  protected setStartHere(): void {
    const editing = this.editing();
    if (editing) {
      this.editing.set({ ...editing, startTime: Math.floor(this.preview.currentTime) });
    }
  }

  protected onStartTimeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const editing = this.editing();
    const seconds = this.parseTime(input.value);
    if (!editing || seconds === null) {
      input.value = this.formatTime(editing?.startTime ?? 0);
      return;
    }
    const max = this.previewDuration() > 0 ? Math.floor(this.previewDuration()) : MAX_START_SECONDS;
    const startTime = Math.min(seconds, max);
    this.editing.set({ ...editing, startTime });
    input.value = this.formatTime(startTime);
    this.preview.currentTime = startTime;
  }

  private parseTime(text: string): number | null {
    const match = /^(?:(\d+):)?(\d+)$/.exec(text.trim());
    if (!match) {
      return null;
    }
    const seconds = Number(match[1] ?? 0) * 60 + Number(match[2]);
    return match[1] !== undefined && Number(match[2]) > 59 ? null : seconds;
  }

  protected formatTime(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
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

  protected select(song: Song): void {
    if (this.busy()) {
      return;
    }
    if (this.editing()?.id === song.id) {
      this.editing.set(null);
      return;
    }
    this.audioError.set('');
    this.editing.set(this.toEditing(song));
  }

  protected startNew(): void {
    if (this.busy()) {
      return;
    }
    this.audioError.set('');
    this.editing.set({
      id: null,
      name: '',
      source: '',
      picture: '',
      zoom: 1,
      focalX: 50,
      focalY: 50,
      startTime: 0,
      audio: null,
      hasAudio: false,
    });
  }

  protected updateField(field: 'name' | 'source', value: string): void {
    const editing = this.editing();
    if (editing) {
      this.editing.set({ ...editing, [field]: value });
    }
  }

  protected updatePicture(picture: string): void {
    const editing = this.editing();
    if (editing) {
      this.editing.set({ ...editing, picture, zoom: 1, focalX: 50, focalY: 50 });
    }
  }

  protected updateFraming(framing: ImageFraming): void {
    const editing = this.editing();
    if (editing) {
      this.editing.set({ ...editing, ...framing });
    }
  }

  protected updateAudio(file: File | null): void {
    const editing = this.editing();
    if (!editing) {
      return;
    }
    if (file && file.size > MAX_AUDIO_BYTES) {
      this.audioError.set('music.fileTooLarge');
      return;
    }
    this.audioError.set('');
    this.editing.set({ ...editing, audio: file });
    if (file && editing.name.trim().length === 0) {
      void this.fillNameFrom(file);
    }
  }

  private async fillNameFrom(file: File): Promise<void> {
    const title = await readMp3Title(file);
    const current = this.editing();
    if (current?.audio === file && current.name.trim().length === 0) {
      this.editing.set({ ...current, name: title });
    }
  }

  protected rejectAudio(): void {
    this.audioError.set('music.onlyMp3');
  }

  protected cancel(): void {
    if (!this.busy()) {
      this.dialogRef.close(false);
    }
  }

  protected save(): void {
    const editing = this.editing();
    if (!editing || !this.editingValid() || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.persist(editing).subscribe({
      next: (saved) => {
        this.busy.set(false);
        this.editing.set(this.toEditing(saved));
        this.songs.update((songs) => {
          const index = songs.findIndex((item) => item.id === saved.id);
          return index === -1 ? [...songs, saved] : songs.map((item) => (item.id === saved.id ? saved : item));
        });
      },
      error: () => this.busy.set(false),
    });
  }

  protected delete(): void {
    const editing = this.editing();
    if (!editing || editing.id === null || this.busy()) {
      return;
    }
    const id = editing.id;
    openConfirmDialog(this.dialog, {
      title: this.translate.instant('music.deleteTitle'),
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
    this.songsService.remove(id).subscribe({
      next: () => {
        this.busy.set(false);
        this.songs.update((songs) => songs.filter((item) => item.id !== id));
        this.editing.set(null);
      },
      error: () => this.busy.set(false),
    });
  }

  protected removeFromMonth(): void {
    const editing = this.editing();
    if (!editing || editing.id === null || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.songsService.unassignMonth(editing.id, this.data.year, this.data.month).subscribe({
      next: () => {
        this.busy.set(false);
        this.dialogRef.close(true);
      },
      error: () => this.busy.set(false),
    });
  }

  protected confirm(): void {
    const editing = this.editing();
    if (!editing || !this.editingValid() || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.persist(editing).subscribe({
      next: (saved) => {
        this.songsService.assignMonth(saved.id, this.data.year, this.data.month).subscribe({
          next: () => {
            this.busy.set(false);
            this.dialogRef.close(true);
          },
          error: () => {
            this.busy.set(false);
            this.editing.set(this.toEditing(saved));
          },
        });
      },
      error: () => this.busy.set(false),
    });
  }

  private toEditing(song: Song): EditingSong {
    return {
      id: song.id,
      name: song.name,
      source: song.source,
      picture: song.picture,
      zoom: song.zoom,
      focalX: song.focalX,
      focalY: song.focalY,
      startTime: song.startTime,
      audio: null,
      hasAudio: song.hasAudio,
    };
  }

  private persist(editing: EditingSong) {
    const input = {
      name: editing.name,
      source: editing.source,
      picture: editing.picture,
      zoom: editing.zoom,
      focalX: editing.focalX,
      focalY: editing.focalY,
      startTime: editing.startTime,
    };
    return editing.id === null
      ? this.songsService.create(input, editing.audio!)
      : this.songsService.update(editing.id, input, editing.audio);
  }
}
