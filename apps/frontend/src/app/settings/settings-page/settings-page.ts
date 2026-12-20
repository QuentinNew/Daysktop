import {Component, inject, signal} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import { TileWithTitle } from '../../ui/layout/tile-with-title/tile-with-title';
import {Button} from '../../ui/atoms/button/button';
import { FileUploader } from '../../ui/atoms/file-uploader/file-uploader';
import { ImportService } from '../import.service';
import { ExportService } from '../export.service';
import { EntriesService } from '../../entries/entries.service';
import { ConfirmDialog } from '../../ui/organisms/confirm-dialog/confirm-dialog';
import { Notification, NotificationVariant } from '../../ui/organisms/notification/notification';

interface SettingsNotification {
  variant: NotificationVariant;
  title: string;
  subtext?: string;
}

@Component({
  selector: 'app-settings-page',
  imports: [TileWithTitle, Button, FileUploader, Notification],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
})
export class SettingsPage {
  private readonly importService = inject(ImportService);
  private readonly exportService = inject(ExportService);
  private readonly entriesService = inject(EntriesService);
  private readonly dialog = inject(MatDialog);

  protected readonly importExtensions = ['.daylio', '.json'];

  protected readonly fileSelected = signal<File | null>(null);

  protected readonly notification = signal<SettingsNotification | null>(null);

  protected onImportFileRejected(): void {
    this.notification.set({
      variant: 'error',
      title: 'Invalid file type',
      subtext: `Accepted types: ${this.importExtensions.join(', ')}`,
    });
  }

  protected onImport(): void {
    const file = this.fileSelected();
    if (!file) {
      return;
    }
    this.importService.importDaylio(file).subscribe({
      next: () => {
        this.fileSelected.set(null);
        this.entriesService.refresh();
        this.notification.set({ variant: 'success', title: 'Import successful' });
      },
      error: (error) => this.notification.set({ variant: 'error', title: 'Import failed', subtext: this.errorSubtext(error) }),
    });
  }

  protected onRemoveEntriesContent(): void {
    const dialogRef = this.dialog.open(ConfirmDialog, {
      width: '420px',
      maxWidth: '95vw',
      panelClass: 'confirm-dialog-panel',
      data: {
        title: 'Remove entries content',
        message:
          'All of your entries\' notes will be replaced with "Lorem ipsum". Activities and moods are not affected. This cannot be undone.',
        confirmLabel: 'Remove entries content',
        confirmColor: 'error',
      },
    });
    dialogRef.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }
      this.entriesService.clearNotes().subscribe({
        next: ({ count }) => {
          this.entriesService.refresh();
          this.notification.set({
            variant: 'success',
            title: `Entry content removed (${count} ${count === 1 ? 'entry' : 'entries'})`,
          });
        },
        error: () => this.notification.set({ variant: 'error', title: 'Remove entries content failed' }),
      });
    });
  }

  protected onExport(): void {
    this.exportService.exportBackup().subscribe({
      next: (blob) => {
        this.downloadBlob(blob, 'daysktop-export.json');
        this.notification.set({ variant: 'success', title: 'Export successful' });
      },
      error: () => this.notification.set({ variant: 'error', title: 'Export failed' }),
    });
  }

  private errorSubtext(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
      const message = (error.error as { message?: unknown }).message;
      if (typeof message === 'string') {
        return message;
      }
      if (Array.isArray(message)) {
        return message.join(', ');
      }
    }
    return '';
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

}
