import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';

@Component({
  selector: 'app-file-uploader',
  imports: [Icon],
  templateUrl: './file-uploader.html',
  styleUrl: './file-uploader.scss',
})
export class FileUploader {
  readonly acceptedExtensions = input<string[]>([]);
  readonly file = input<File | null>(null);

  readonly fileChange = output<File | null>();
  readonly error = output<string>();

  protected readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  protected readonly isDragOver = signal(false);

  protected readonly acceptedLabel = computed(() => this.acceptedExtensions().join(', '));
  protected readonly acceptAttr = computed(() => this.acceptedExtensions().join(','));
  protected readonly fileSize = computed(() => {
    const selected = this.file();
    return selected ? formatFileSize(selected.size) : '';
  });

  protected onZoneClick(): void {
    this.fileInput()?.nativeElement.click();
  }

  protected onInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const selected = input.files?.[0];
    input.value = '';
    if (selected) {
      this.handleFile(selected);
    }
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  protected onDragLeave(): void {
    this.isDragOver.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    const dropped = event.dataTransfer?.files?.[0];
    if (dropped) {
      this.handleFile(dropped);
    }
  }

  protected onRemove(): void {
    this.fileChange.emit(null);
  }

  private handleFile(candidate: File): void {
    if (!this.isAccepted(candidate.name)) {
      this.error.emit(`"${candidate.name}" is not an accepted file type. Accepted types: ${this.acceptedLabel()}`);
      return;
    }
    this.fileChange.emit(candidate);
  }

  private isAccepted(name: string): boolean {
    const lower = name.toLowerCase();
    return this.acceptedExtensions().some((extension) => lower.endsWith(extension.toLowerCase()));
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes}o`;
  }
  if (bytes < 1024 ** 2) {
    return `${(bytes / 1024).toFixed(1)}Ko`;
  }
  return `${(bytes / 1024 ** 2).toFixed(1)}Mo`;
}
