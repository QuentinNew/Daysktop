import { Component, HostListener, OnDestroy, computed, inject, linkedSignal, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SongPlayback } from '../../songs/song-playback';
import { Button } from '../../ui/atoms/button/button';
import { Icon } from '../../ui/atoms/icon/icon';
import { pictureFileUrl } from '../picture-file-url';
import { Picture } from '../picture.model';
import { PicturesService } from '../pictures.service';

export interface PictureViewerDialogData {
  pictures: Picture[];
  index: number;
}

@Component({
  selector: 'app-picture-viewer-dialog',
  imports: [Button, Icon, TranslatePipe],
  templateUrl: './picture-viewer-dialog.html',
  styleUrl: './picture-viewer-dialog.scss',
})
export class PictureViewerDialog implements OnDestroy {
  private readonly data = inject<PictureViewerDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<PictureViewerDialog>);
  private readonly translate = inject(TranslateService);
  private readonly picturesService = inject(PicturesService);
  private readonly songPlayback = inject(SongPlayback);

  protected readonly fileUrl = pictureFileUrl;
  protected readonly pictures = this.data.pictures;
  protected readonly index = signal(this.data.index);
  protected readonly picture = computed(() => this.pictures[this.index()]);
  protected readonly failed = linkedSignal({ source: this.picture, computation: () => false });
  protected readonly ratio = linkedSignal<Picture, number | undefined>({
    source: this.picture,
    computation: () => undefined,
  });
  protected readonly showsInfo = signal(false);

  protected readonly date = computed(() =>
    new Intl.DateTimeFormat(this.translate.currentLang()!, { dateStyle: 'long', timeZone: 'UTC' }).format(
      new Date(this.picture().takenAt),
    ),
  );

  private musicSuspended = false;

  ngOnDestroy(): void {
    if (this.musicSuspended) {
      void this.songPlayback.resume();
    }
  }

  @HostListener('window:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      // A focused video would also seek.
      event.preventDefault();
      this.move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  protected move(delta: number): void {
    this.index.update((index) => (index + delta + this.pictures.length) % this.pictures.length);
  }

  protected close(): void {
    this.dialogRef.close();
  }

  protected suspendMusic(): void {
    if (!this.musicSuspended) {
      this.musicSuspended = true;
      this.songPlayback.suspend();
    }
  }

  protected onVideoLoaded(video: HTMLVideoElement): void {
    // With an unsupported video format, some browsers only play the sound.
    if (video.videoWidth === 0) {
      this.failed.set(true);
    } else {
      this.ratio.set(video.videoWidth / video.videoHeight);
    }
  }

  protected openFolder(): void {
    this.picturesService.showInFolder(this.picture().id).subscribe({ error: () => undefined });
  }
}
