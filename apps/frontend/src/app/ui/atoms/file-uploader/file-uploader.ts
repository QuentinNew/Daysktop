import { Component, computed, ElementRef, inject, input, model, output, signal, viewChild } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-file-uploader',
  imports: [Icon, MatTooltipModule, TranslatePipe],
  templateUrl: './file-uploader.html',
  styleUrl: './file-uploader.scss',
})
export class FileUploader {
  private readonly translate = inject(TranslateService);

  /** Allowed extensions, lowercase with a leading dot (e.g. `['.daylio', '.json']`). */
  readonly accept = input<string[]>([]);
  readonly file = model<File | null>(null);
  readonly fileRejected = output<File>();

  /** @ignore */
  protected readonly dragging = signal(false);
  /** @ignore */
  protected readonly acceptLabel = computed(() => this.accept().join(', '));
  /** @ignore */
  protected readonly acceptAttribute = computed(() => this.accept().join(','));
  /** @ignore */
  protected readonly sizeLabel = computed(() => this.formatSize(this.file()?.size ?? 0));

  private readonly input = viewChild<ElementRef<HTMLInputElement>>('picker');

  protected openPicker(): void {
    this.input()?.nativeElement.click();
  }

  protected onPick(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.handleFile(target.files?.[0]);
    target.value = '';
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.handleFile(event.dataTransfer?.files[0]);
  }

  protected remove(): void {
    this.file.set(null);
  }

  private handleFile(file: File | undefined): void {
    if (!file) {
      return;
    }
    const name = file.name.toLowerCase();
    if (this.accept().some((extension) => name.endsWith(extension))) {
      this.file.set(file);
    } else {
      this.fileRejected.emit(file);
    }
  }

  private formatSize(bytes: number): { unitKey: string; size: string } {
    if (bytes >= 1024 * 1024) {
      return { unitKey: 'fileUploader.megabytes', size: this.formatDecimal(bytes / (1024 * 1024)) };
    }
    if (bytes >= 1024) {
      return { unitKey: 'fileUploader.kilobytes', size: this.formatDecimal(bytes / 1024) };
    }
    return { unitKey: 'fileUploader.bytes', size: String(bytes) };
  }

  private formatDecimal(value: number): string {
    return value.toLocaleString(this.translate.currentLang()!, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      useGrouping: false,
    });
  }
}
