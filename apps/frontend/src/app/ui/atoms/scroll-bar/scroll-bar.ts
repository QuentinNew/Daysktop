import { Component, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { CdkDrag, CdkDragMove } from '@angular/cdk/drag-drop';

@Component({
  selector: 'app-scroll-bar',
  imports: [CdkDrag],
  templateUrl: './scroll-bar.html',
  styleUrl: './scroll-bar.scss',
})
export class ScrollBar {
  readonly progress = input(0);
  readonly height = input<number | undefined>(undefined);
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  readonly progressChange = output<number>();

  protected readonly freeDragPosition = signal({ x: 0, y: 0 });

  private readonly bar = viewChild<ElementRef<HTMLDivElement>>('bar');

  protected onTrackMouseDown(event: MouseEvent): void {
    this.emitProgressFor(this.orientation() === 'horizontal' ? event.clientX : event.clientY);
  }

  protected onThumbDragMoved(event: CdkDragMove): void {
    const native = event.event;
    const point = native instanceof MouseEvent ? native : (native.touches[0] ?? native.changedTouches[0]);
    this.emitProgressFor(this.orientation() === 'horizontal' ? point?.clientX ?? 0 : point?.clientY ?? 0);
    this.freeDragPosition.set({ x: 0, y: 0 });
  }

  private emitProgressFor(client: number): void {
    const bar = this.bar()?.nativeElement;
    if (!bar) {
      return;
    }

    const rect = bar.getBoundingClientRect();
    const horizontal = this.orientation() === 'horizontal';
    const length = horizontal ? rect.width : rect.height;
    const ratio = length === 0 ? 0 : (client - (horizontal ? rect.left : rect.top)) / length;
    this.progressChange.emit(Math.min(1, Math.max(0, ratio)));
  }
}
