import { Component, input } from '@angular/core';
import { Mood, MoodFace } from '../../atoms/mood/mood';

export interface MoodSlice {
  face: MoodFace;
  color: string;
}

const SLICE_GAP_PX = 2;

@Component({
  selector: 'app-mood-button',
  imports: [Mood],
  templateUrl: './mood-button.html',
  styleUrl: './mood-button.scss',
})
export class MoodButton {
  /** Each mood fills a vertical slice of the button, from left to right. */
  readonly moods = input.required<MoodSlice[]>();
  readonly size = input(40);
  readonly selected = input(false);

  protected clipPath(index: number): string {
    const count = this.moods().length;
    const inset = (slicesBeside: number) =>
      slicesBeside === 0 ? '0px' : `calc(${(slicesBeside / count) * 100}% + ${SLICE_GAP_PX / 2}px)`;
    return count === 1 ? 'none' : `inset(0 ${inset(count - 1 - index)} 0 ${inset(index)})`;
  }
}
