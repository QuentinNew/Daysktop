import { Component, computed, input, output } from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';
import { TranslatePipe } from '@ngx-translate/core';
import { Icon } from '../../atoms/icon/icon';
import { ImageFramer } from '../../atoms/image-framer/image-framer';
import { ScrollBar } from '../../atoms/scroll-bar/scroll-bar';

export interface MusicPlayerSong {
  name: string;
  source: string;
  picture: string;
  zoom: number;
  focalX: number;
  focalY: number;
}

function formatTime(seconds: number, padMinutes: boolean): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const minutes = Math.floor(total / 60);
  const rest = String(total % 60).padStart(2, '0');
  return `${padMinutes ? String(minutes).padStart(2, '0') : minutes}:${rest}`;
}

@Component({
  selector: 'app-music-player',
  imports: [Icon, ImageFramer, MatMenuModule, ScrollBar, TranslatePipe],
  templateUrl: './music-player.html',
  styleUrl: './music-player.scss',
})
export class MusicPlayer {
  readonly song = input<MusicPlayerSong | null>(null);
  readonly playing = input(false);
  readonly currentTime = input(0);
  readonly duration = input(0);
  readonly audioMissing = input(false);
  readonly editable = input(true);

  readonly addClick = output<void>();
  readonly editClick = output<void>();
  readonly removeClick = output<void>();
  readonly playToggle = output<void>();
  readonly seek = output<number>();

  /** @ignore */
  protected readonly progress = computed(() => (this.duration() > 0 ? this.currentTime() / this.duration() : 0));
  /** @ignore */
  protected readonly currentLabel = computed(() => formatTime(this.currentTime(), true));
  /** @ignore */
  protected readonly durationLabel = computed(() => formatTime(this.duration(), false));

  protected onProgressChange(progress: number): void {
    this.seek.emit(progress * this.duration());
  }
}
