import { Component, ElementRef, afterRenderEffect, computed, inject, input, signal, viewChild } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SettingsService } from '../../settings/settings.service';
import { Song } from '../../songs/song.model';
import { SongPlayback } from '../../songs/song-playback';
import { Icon } from '../../ui/atoms/icon/icon';
import { ImageFramer } from '../../ui/atoms/image-framer/image-framer';
import { ScrollBar } from '../../ui/atoms/scroll-bar/scroll-bar';
import { TileWithTitle } from '../../ui/layout/tile-with-title/tile-with-title';
import { MusicPlayer } from '../../ui/organisms/music-player/music-player';
import { YearSong } from '../year-statistics';

@Component({
  selector: 'app-songs-panel',
  imports: [Icon, ImageFramer, MusicPlayer, ScrollBar, TileWithTitle, TranslatePipe],
  templateUrl: './songs-panel.html',
  styleUrl: './songs-panel.scss',
})
export class SongsPanel {
  private readonly translate = inject(TranslateService);
  private readonly settings = inject(SettingsService);
  protected readonly playback = inject(SongPlayback);

  readonly songs = input.required<YearSong[]>();

  protected readonly rows = computed(() => {
    const formatter = new Intl.DateTimeFormat(this.translate.currentLang()!, { month: 'short' });
    return this.songs().map(({ song, month }) => ({
      song,
      month,
      monthLabel: formatter.format(new Date(2000, month - 1, 1)),
    }));
  });

  /** The music goes on from one page to another: a song of another year stays shown while it plays. */
  protected readonly shownSong = computed(() => {
    const loaded = this.playback.song();
    return loaded && (this.playback.playing() || this.songs().some(({ song }) => song.id === loaded.id))
      ? loaded
      : this.songs()[0].song;
  });
  protected readonly shownSongLoaded = computed(
    () => this.shownSong().id === this.playback.song()?.id && !this.playback.loading(),
  );

  protected readonly scrollProgress = signal(0);
  protected readonly overflows = signal(false);
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  constructor() {
    afterRenderEffect((onCleanup) => {
      this.songs();
      const el = this.list().nativeElement;
      el.scrollTop = 0;

      const update = () => {
        this.overflows.set(el.scrollHeight > el.clientHeight);
        this.onScroll();
      };
      update();

      const observer = new ResizeObserver(update);
      observer.observe(el);
      onCleanup(() => observer.disconnect());
    });
  }

  protected playOrPause(song: Song): void {
    if (song.id !== this.playback.song()?.id) {
      void this.playback.load(song);
      if (this.settings.musicAutoplay) {
        return;
      }
    }
    void this.playback.toggle();
  }

  protected onScroll(): void {
    const el = this.list().nativeElement;
    const maxScroll = el.scrollHeight - el.clientHeight;
    this.scrollProgress.set(maxScroll > 0 ? el.scrollTop / maxScroll : 0);
  }

  protected onScrollBarChange(progress: number): void {
    const el = this.list().nativeElement;
    el.scrollTop = progress * (el.scrollHeight - el.clientHeight);
    this.scrollProgress.set(progress);
  }
}
