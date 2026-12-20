import { Component, ElementRef, computed, input, output, viewChild } from '@angular/core';

const KEYBOARD_STEP = 0.05;

@Component({
  selector: 'app-scroll-bar',
  imports: [],
  templateUrl: './scroll-bar.html',
  styleUrl: './scroll-bar.scss',
})
export class ScrollBar {
  readonly progress = input(0);
  readonly height = input<number | undefined>(undefined);
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  readonly progressChange = output<number>();

  protected readonly valueNow = computed(() => Math.round(this.progress() * 100));

  private readonly bar = viewChild<ElementRef<HTMLDivElement>>('bar');
  private dragging = false;

  protected onPointerDown(event: PointerEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.dragging = true;
    this.emitProgressFor(event);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.dragging) {
      this.emitProgressFor(event);
    }
  }

  protected onPointerUp(): void {
    this.dragging = false;
  }

  protected onKeydown(event: KeyboardEvent): void {
    const horizontal = this.orientation() === 'horizontal';
    const back = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const forward = horizontal ? 'ArrowRight' : 'ArrowDown';
    let next: number;
    if (event.key === back) {
      next = this.progress() - KEYBOARD_STEP;
    } else if (event.key === forward) {
      next = this.progress() + KEYBOARD_STEP;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = 1;
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.progressChange.emit(Math.min(1, Math.max(0, next)));
  }

  private emitProgressFor(event: PointerEvent): void {
    const bar = this.bar()?.nativeElement;
    if (!bar) {
      return;
    }

    const rect = bar.getBoundingClientRect();
    const horizontal = this.orientation() === 'horizontal';
    const length = horizontal ? rect.width : rect.height;
    const client = horizontal ? event.clientX : event.clientY;
    const ratio = length === 0 ? 0 : (client - (horizontal ? rect.left : rect.top)) / length;
    this.progressChange.emit(Math.min(1, Math.max(0, ratio)));
  }
}
