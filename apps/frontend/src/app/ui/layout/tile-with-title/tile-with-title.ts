import { Component, input } from '@angular/core';
import { TextTile } from '../text-tile/text-tile';
import { Tile } from '../tile/tile';

@Component({
  selector: 'app-tile-with-title',
  imports: [TextTile, Tile],
  templateUrl: './tile-with-title.html',
  styleUrl: './tile-with-title.scss',
  host: { '[attr.title]': 'null' },
})
export class TileWithTitle {
  readonly title = input.required<string>();
  /** In pixels, or null to let the parent size the tile. */
  readonly width = input<number | null>(420);
}
