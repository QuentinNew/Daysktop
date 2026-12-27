import { Component, ElementRef, afterRenderEffect, input, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { mosaicMedia } from '../../media/media-groups';
import { MediaMosaicCard } from '../../ui/atoms/media-mosaic-card/media-mosaic-card';
import { ScrollBar } from '../../ui/atoms/scroll-bar/scroll-bar';
import { TileWithTitle } from '../../ui/layout/tile-with-title/tile-with-title';
import { YearMedia } from '../year-statistics';

@Component({
  selector: 'app-media-panel',
  imports: [MediaMosaicCard, ScrollBar, TileWithTitle, TranslatePipe],
  templateUrl: './media-panel.html',
  styleUrl: './media-panel.scss',
})
export class MediaPanel {
  readonly heading = input.required<string>();
  readonly media = input.required<YearMedia[]>();
  readonly width = input.required<number>();

  protected readonly mosaicMedia = mosaicMedia;

  protected readonly scrollProgress = signal(0);
  protected readonly overflows = signal(false);
  private readonly grid = viewChild.required<ElementRef<HTMLElement>>('grid');

  constructor() {
    afterRenderEffect((onCleanup) => {
      this.media();
      const el = this.grid().nativeElement;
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

  protected onScroll(): void {
    const el = this.grid().nativeElement;
    const maxScroll = el.scrollHeight - el.clientHeight;
    this.scrollProgress.set(maxScroll > 0 ? el.scrollTop / maxScroll : 0);
  }

  protected onScrollBarChange(progress: number): void {
    const el = this.grid().nativeElement;
    el.scrollTop = progress * (el.scrollHeight - el.clientHeight);
    this.scrollProgress.set(progress);
  }
}
