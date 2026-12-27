import { Component, computed, input, signal } from '@angular/core';
import { computeImageFraming } from '../../../media/image-framing';
import { getCachedAspectRatio, setCachedAspectRatio } from '../../../media/image-aspect-ratio-cache';

@Component({
  selector: 'app-media-picture',
  imports: [],
  templateUrl: './media-picture.html',
  styleUrl: './media-picture.scss',
})
export class MediaPicture {
  readonly image = input.required<string>();
  readonly alt = input.required<string>();
  readonly zoom = input(1);
  readonly focalX = input(50);
  readonly focalY = input(50);
  /** Width of the parent divided by its height. */
  readonly frameRatio = input(1);

  private readonly loaded = signal<{ url: string; ratio: number } | null>(null);
  private readonly loadedRatio = computed(() => (this.loaded()?.url === this.image() ? this.loaded()!.ratio : null));
  protected readonly aspectRatio = computed(() => this.loadedRatio() ?? getCachedAspectRatio(this.image()) ?? 1);
  protected readonly ready = computed(
    () => this.loadedRatio() !== null || getCachedAspectRatio(this.image()) !== undefined,
  );
  protected readonly framing = computed(() =>
    computeImageFraming(this.zoom(), this.focalX(), this.focalY(), this.aspectRatio() / this.frameRatio()),
  );

  protected onImageLoad(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const ratio = img.naturalWidth / img.naturalHeight;
      setCachedAspectRatio(this.image(), ratio);
      this.loaded.set({ url: this.image(), ratio });
    }
  }
}
