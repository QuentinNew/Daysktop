import {Component, inject, signal, viewChild} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LanguageService } from '../../i18n/language.service';
import { Language } from '../../i18n/translations';
import { TileWithTitle } from '../../ui/layout/tile-with-title/tile-with-title';
import {Button} from '../../ui/atoms/button/button';
import { Select, SelectOption } from '../../ui/atoms/select/select';
import { ImportDialog, ImportDialogResult } from '../import-dialog/import-dialog';
import { ImportService } from '../import.service';
import { ExportService } from '../export.service';
import { EntriesService } from '../../entries/entries.service';
import { openConfirmDialog } from '../../ui/organisms/confirm-dialog/confirm-dialog';
import { Notification } from '../../ui/organisms/notification/notification';
import { LlmSettings } from '../llm-settings/llm-settings';
import { PicturesSettings } from '../pictures-settings/pictures-settings';
import { SettingsNotification } from '../settings-notification';

const LANGUAGES: SelectOption<Language>[] = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
];

@Component({
  selector: 'app-settings-page',
  imports: [TileWithTitle, Button, LlmSettings, Notification, PicturesSettings, Select, TranslatePipe],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
})
export class SettingsPage {
  private readonly importService = inject(ImportService);
  private readonly exportService = inject(ExportService);
  private readonly entriesService = inject(EntriesService);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);
  private readonly languageService = inject(LanguageService);

  private readonly picturesSettings = viewChild.required(PicturesSettings);

  protected readonly languages = LANGUAGES;
  protected readonly language = this.languageService.current;

  protected readonly notification = signal<SettingsNotification | null>(null);

  protected onLanguageChange(language: Language): void {
    this.languageService.change(language).subscribe({
      error: () => this.notification.set({ variant: 'error', titleKey: 'settings.languageSaveFailed' }),
    });
  }

  protected onImport(): void {
    this.dialog
      .open<ImportDialog, void, ImportDialogResult>(ImportDialog, {
        width: '420px',
        maxWidth: '95vw',
        panelClass: 'confirm-dialog-panel',
      })
      .afterClosed()
      .subscribe((result) => {
        if (result) {
          this.importFile(result.file, result.replaceEntries);
        }
      });
  }

  private importFile(file: File, replaceEntries: boolean): void {
    this.importService.importDaylio(file, replaceEntries).subscribe({
      next: () => {
        this.entriesService.refresh();
        this.languageService.load().subscribe();
        this.notification.set({ variant: 'success', titleKey: 'settings.importSuccessful' });
        this.picturesSettings().rescanAfterImport();
      },
      error: (error) => this.notification.set({ variant: 'error', titleKey: 'settings.importFailed', subtext: this.errorSubtext(error) }),
    });
  }

  protected onRemoveEntriesContent(): void {
    openConfirmDialog(this.dialog, {
      title: this.translate.instant('settings.removeContent'),
      message: this.translate.instant('settings.removeContentWarning'),
      confirmLabel: this.translate.instant('settings.removeContent'),
      confirmColor: 'error',
    }).subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }
      this.entriesService.clearNotes().subscribe({
        next: ({ count }) => {
          this.entriesService.refresh();
          this.notification.set({
            variant: 'success',
            titleKey: count === 1 ? 'settings.contentRemoved.one' : 'settings.contentRemoved.other',
            params: { count },
          });
        },
        error: () => this.notification.set({ variant: 'error', titleKey: 'settings.contentRemoveFailed' }),
      });
    });
  }

  protected onExport(): void {
    this.exportService.exportBackup().subscribe({
      next: (blob) => {
        this.downloadBlob(blob, 'daysktop-export.json');
        this.notification.set({ variant: 'success', titleKey: 'settings.exportSuccessful' });
      },
      error: () => this.notification.set({ variant: 'error', titleKey: 'settings.exportFailed' }),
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
