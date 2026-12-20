import { Injectable, OnDestroy, signal } from '@angular/core';
import { Song } from './song.model';
import { songAudioUrl } from './songs.service';

export const FADE_OUT_MS = 300;
export const FADE_IN_MS = 600;

/**
 * Plays the song of the displayed month: loops it, fades between songs and
 * remembers a manual pause. Provided per page so leaving the page stops the music.
 */
@Injectable()
export class SongPlayback implements OnDestroy {
  readonly playing = signal(false);
  readonly currentTime = signal(0);
  readonly duration = signal(0);

  private readonly audio = new Audio();
  private currentKey: string | null = null;
  private userPaused = false;
  private suspended = false;
  /** Bumped on every change of song so a stale fade or play() never wins. */
  private generation = 0;

  constructor() {
    this.audio.loop = true;
    this.audio.addEventListener('timeupdate', () => this.currentTime.set(this.audio.currentTime));
    this.audio.addEventListener('loadedmetadata', () => this.duration.set(this.audio.duration));
    this.audio.addEventListener('play', () => this.playing.set(true));
    this.audio.addEventListener('pause', () => this.playing.set(false));
  }

  /** Switches to `song` (or silence). Does nothing when it is already the loaded one. */
  async load(song: Song | null): Promise<void> {
    const key = song?.hasAudio ? `${song.id}:${song.audioPath}` : null;
    if (key === this.currentKey) {
      return;
    }
    this.currentKey = key;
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
      return;
    }

    this.audio.src = songAudioUrl(song);
    this.audio.currentTime = song.startTime;
    this.currentTime.set(song.startTime);
    if (!this.userPaused) {
      await this.play(generation);
    }
  }

  async toggle(): Promise<void> {
    if (!this.currentKey) {
      return;
    }
    if (this.audio.paused) {
      this.userPaused = false;
      await this.play(this.generation);
    } else {
      this.userPaused = true;
      this.audio.pause();
    }
  }

  /** Silences the page music (e.g. while a preview plays); `resume` restores it. */
  suspend(): void {
    this.suspended = !this.audio.paused;
    this.audio.pause();
  }

  async resume(): Promise<void> {
    if (this.suspended && this.currentKey) {
      await this.play(this.generation);
    }
    this.suspended = false;
  }

  seek(seconds: number): void {
    this.audio.currentTime = seconds;
    this.currentTime.set(seconds);
  }

  ngOnDestroy(): void {
    this.currentKey = null;
    const generation = ++this.generation;
    void this.fadeTo(0, FADE_OUT_MS, generation).then(() => {
      if (generation === this.generation) {
        this.audio.pause();
        this.audio.removeAttribute('src');
      }
    });
  }

  private async play(generation: number): Promise<void> {
    this.audio.volume = 0;
    try {
      await this.audio.play();
    } catch {
      // Autoplay refused by the browser: stay paused until the user presses play.
      return;
    }
    await this.fadeTo(1, FADE_IN_MS, generation);
  }

  /** Ramps the volume; resolves early when a newer generation takes over. */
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
