import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Tile } from '../../layout/tile/tile';
import { MediaPicture } from '../media-picture/media-picture';

@Component({
  selector: 'app-media-card',
  imports: [MediaPicture, Tile, TranslatePipe],
  templateUrl: './media-card.html',
  styleUrl: './media-card.scss',
})
export class MediaCard {
  readonly image = input.required<string>();
  readonly name = input.required<string>();
  /** In pixels, or null to fill the width of the parent. */
  readonly size = input<number | null>(160);
  readonly selected = input(false);
  readonly noText = input(false);
  readonly deletable = input(false);
  readonly zoom = input(1);
  readonly focalX = input(50);
  readonly focalY = input(50);

  readonly deleteClick = output<void>();
}
