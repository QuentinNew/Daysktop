import { Component, computed, input, output } from '@angular/core';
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
  imports: [Icon, ImageFramer, ScrollBar],
  templateUrl: './music-player.html',
  styleUrl: './music-player.scss',
})
export class MusicPlayer {
  /** Null shows the "add a music" state. */
  readonly song = input<MusicPlayerSong | null>(null);
  readonly playing = input(false);
  readonly currentTime = input(0);
  readonly duration = input(0);
  /** The song exists but its mp3 is not on the server: playback is disabled. */
  readonly audioMissing = input(false);

  readonly addClick = output<void>();
  readonly editClick = output<void>();
  readonly playToggle = output<void>();
  /** Requested position, in seconds. */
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
