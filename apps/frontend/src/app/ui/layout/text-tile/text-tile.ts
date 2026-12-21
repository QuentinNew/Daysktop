import { Component, input } from '@angular/core';

@Component({
  selector: 'app-text-tile',
  imports: [],
  templateUrl: './text-tile.html',
  styleUrl: './text-tile.scss',
})
export class TextTile {
  readonly color = input('var(--mat-sys-primary)');
  /** In pixels, or null to let the parent size the tile. */
  readonly width = input<number | null>(240);
}
