import { Injectable, inject, signal } from '@angular/core';
import { SettingsService } from '../settings/settings.service';
import { Song } from './song.model';
import { songAudioUrl } from './song-audio-url';

export const FADE_OUT_MS = 300;
export const FADE_IN_MS = 600;
export const GAP_MS = 400;

@Injectable({ providedIn: 'root' })
export class SongPlayback {
  /** Last song asked for, playing or not. */
  readonly song = signal<Song | null>(null);
  /** Until the song asked for replaces the one that fades out. */
  readonly loading = signal(false);
  readonly playing = signal(false);
  readonly currentTime = signal(0);
  readonly duration = signal(0);

  private readonly settings = inject(SettingsService);
  private readonly audio = new Audio();
  private currentKey: string | null = null;
  private suspended = false;
  private resumeOnRelease = false;
  private loadedKey: string | null = null;
  private generation = 0;

  constructor() {
    this.audio.loop = true;
    this.audio.addEventListener('timeupdate', () => this.currentTime.set(this.audio.currentTime));
    this.audio.addEventListener('loadedmetadata', () => this.duration.set(this.audio.duration));
    this.audio.addEventListener('play', () => this.playing.set(true));
    this.audio.addEventListener('pause', () => this.playing.set(false));
  }

  async load(song: Song | null): Promise<void> {
    this.song.set(song);
    const key = song?.hasAudio ? `${song.id}:${song.audioPath}` : null;
    if (key === this.currentKey) {
      return;
    }
    this.currentKey = key;
    this.loading.set(true);
    const generation = ++this.generation;

    await this.fadeTo(0, FADE_OUT_MS, generation);
    if (generation !== this.generation) {
      return;
    }
    this.audio.pause();
    this.currentTime.set(0);
    this.duration.set(0);

    if (!song || key === null) {
      this.audio.removeAttribute('src');
      this.loadedKey = null;
      this.loading.set(false);
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, GAP_MS));
    if (generation !== this.generation) {
      return;
    }

    this.audio.src = songAudioUrl(song);
    this.loadedKey = key;
    this.audio.currentTime = song.startTime;
    this.currentTime.set(song.startTime);
    this.loading.set(false);
    if (this.settings.musicAutoplay) {
      if (this.suspended) {
        this.resumeOnRelease = true;
      } else {
        await this.play(generation);
      }
    }
  }

  async toggle(): Promise<void> {
    if (!this.currentKey) {
      return;
    }
    if (this.loadedKey !== this.currentKey) {
      this.settings.saveMusicAutoplay(true);
      return;
    }
    if (this.audio.paused) {
      this.settings.saveMusicAutoplay(true);
      await this.play(this.generation);
    } else {
      this.settings.saveMusicAutoplay(false);
      this.audio.pause();
    }
  }

  suspend(): void {
    this.resumeOnRelease = !this.audio.paused;
    this.suspended = true;
    this.audio.pause();
  }

  async resume(): Promise<void> {
    const { resumeOnRelease } = this;
    this.suspended = false;
    this.resumeOnRelease = false;
    if (resumeOnRelease && this.currentKey && this.loadedKey === this.currentKey) {
      await this.play(this.generation);
    }
  }

  seek(seconds: number): void {
    this.audio.currentTime = seconds;
    this.currentTime.set(seconds);
  }

  private async play(generation: number): Promise<void> {
    this.audio.volume = 0;
    try {
      await this.audio.play();
    } catch (error) {
      if ((error as DOMException).name === 'NotAllowedError') {
        document.addEventListener('click', this.playOnInteraction);
        document.addEventListener('keydown', this.playOnInteraction);
      }
      return;
    }
    document.removeEventListener('click', this.playOnInteraction);
    document.removeEventListener('keydown', this.playOnInteraction);
    await this.fadeTo(1, FADE_IN_MS, generation);
  }

  /** Browsers may block sound until the user interacts with the page. */
  private readonly playOnInteraction = (event: Event): void => {
    // A key press on a button also clicks it: playing now would make the play button pause.
    if (event.type === 'keydown' && (event.target as Element).closest('button')) {
      return;
    }
    if (
      this.audio.paused &&
      this.settings.musicAutoplay &&
      !this.suspended &&
      this.currentKey &&
      this.loadedKey === this.currentKey
    ) {
      void this.play(this.generation);
    }
  };

  private fadeTo(target: number, durationMs: number, generation: number): Promise<void> {
    const from = this.audio.volume;
    if (this.audio.paused || from === target) {
      this.audio.volume = target;
      return Promise.resolve();
    }
    const start = performance.now();
    return new Promise((resolve) => {
      const step = (now: number) => {
        if (generation !== this.generation) {
          resolve();
          return;
        }
        const progress = Math.min(1, (now - start) / durationMs);
        this.audio.volume = from + (target - from) * progress;
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(step);
    });
  }
}
