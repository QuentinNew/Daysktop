import { Component, input } from '@angular/core';

@Component({
  selector: 'app-tile',
  imports: [],
  templateUrl: './tile.html',
  styleUrl: './tile.scss',
})
export class Tile {
  readonly color = input('var(--mat-sys-secondary)');
  /** In pixels, or null to fill the parent. */
  readonly width = input<number | null>(64);
  readonly height = input<number | null>(64);
}
