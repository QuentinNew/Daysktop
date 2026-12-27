import { Component, input } from '@angular/core';
import { Media } from '../../../media/media.model';
import { Tile } from '../../layout/tile/tile';
import { MediaPicture } from '../media-picture/media-picture';

@Component({
  selector: 'app-media-mosaic-card',
  imports: [MediaPicture, Tile],
  templateUrl: './media-mosaic-card.html',
  styleUrl: './media-mosaic-card.scss',
})
export class MediaMosaicCard {
  readonly name = input.required<string>();
  /** Up to 4. */
  readonly pictures = input.required<Pick<Media, 'picture' | 'zoom' | 'focalX' | 'focalY'>[]>();
  /** In pixels, or null to fill the width of the parent. */
  readonly size = input<number | null>(160);

  protected isTall(index: number): boolean {
    const count = this.pictures().length;
    return count === 2 || (count === 3 && index === 0);
  }
}
