import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { SongsService } from '../songs.service';
import { Song } from '../song.model';
import { SearchBar } from '../../ui/atoms/search-bar/search-bar';
import { MediaCard } from '../../ui/atoms/media-card/media-card';
import { Button } from '../../ui/atoms/button/button';
import { TextField } from '../../ui/atoms/text-field/text-field';
import { Tile } from '../../ui/layout/tile/tile';
import { ImageFramer, ImageFraming } from '../../ui/atoms/image-framer/image-framer';
import { ScrollBar } from '../../ui/atoms/scroll-bar/scroll-bar';
import { FileUploader } from '../../ui/atoms/file-uploader/file-uploader';

export interface SongPickerDialogData {
  year: number;
  month: number;
  songId?: number;
  /** True when the song is already assigned to this month (opened from the player's pencil). */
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
  audio: File | null;
  hasAudio: boolean;
}

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

@Component({
  selector: 'app-song-picker-dialog',
  imports: [SearchBar, MediaCard, Button, TextField, Tile, ImageFramer, ScrollBar, FileUploader],
  templateUrl: './song-picker-dialog.html',
  styleUrl: './song-picker-dialog.scss',
})
export class SongPickerDialog {
  protected readonly data = inject<SongPickerDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<SongPickerDialog, boolean>);
  private readonly songsService = inject(SongsService);

  protected readonly search = signal('');
  protected readonly songs = signal<Song[]>([]);
  protected readonly editing = signal<EditingSong | null>(null);
  protected readonly busy = signal(false);
  protected readonly audioError = signal('');
  /** True once the library or the month assignment changed, so the page must refresh. */
  private changed = false;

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

  constructor() {
    this.songsService.list().subscribe((songs) => {
      this.songs.set(songs);
      const preselected = songs.find((item) => item.id === this.data.songId);
      if (preselected) {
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
    if (this.editing()?.id === song.id) {
      this.editing.set(null);
      return;
    }
    this.audioError.set('');
    this.editing.set(this.toEditing(song));
  }

  protected startNew(): void {
    this.audioError.set('');
    this.editing.set({
      id: null,
      name: '',
      source: '',
      picture: '',
      zoom: 1,
      focalX: 50,
      focalY: 50,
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
      this.audioError.set('The file is larger than 20 MB');
      return;
    }
    this.audioError.set('');
    this.editing.set({ ...editing, audio: file });
  }

  protected rejectAudio(): void {
    this.audioError.set('Only .mp3 files are accepted');
  }

  protected cancel(): void {
    this.dialogRef.close(this.changed);
  }

  protected save(): void {
    const editing = this.editing();
    if (!editing || !this.editingValid() || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.persist(editing).subscribe((saved) => {
      this.busy.set(false);
      this.changed = true;
      this.editing.set(this.toEditing(saved));
      this.songs.update((songs) => {
        const index = songs.findIndex((item) => item.id === saved.id);
        return index === -1 ? [...songs, saved] : songs.map((item) => (item.id === saved.id ? saved : item));
      });
    });
  }

  protected delete(): void {
    const editing = this.editing();
    if (!editing || editing.id === null || this.busy()) {
      return;
    }
    if (!confirm(`Delete "${editing.name}"? This cannot be undone.`)) {
      return;
    }
    const id = editing.id;
    this.busy.set(true);
    this.songsService.remove(id).subscribe(() => {
      this.busy.set(false);
      this.changed = true;
      this.songs.update((songs) => songs.filter((item) => item.id !== id));
      this.editing.set(null);
    });
  }

  protected removeFromMonth(): void {
    const editing = this.editing();
    if (!editing || editing.id === null || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.songsService.unassignMonth(editing.id, this.data.year, this.data.month).subscribe(() => {
      this.busy.set(false);
      this.dialogRef.close(true);
    });
  }

  protected confirm(): void {
    const editing = this.editing();
    if (!editing || !this.editingValid() || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.persist(editing).subscribe((saved) => {
      this.songsService.assignMonth(saved.id, this.data.year, this.data.month).subscribe(() => {
        this.busy.set(false);
        this.dialogRef.close(true);
      });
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
    };
    return editing.id === null
      ? this.songsService.create(input, editing.audio!)
      : this.songsService.update(editing.id, input, editing.audio);
  }
}
