import { Component, inject, signal } from '@angular/core';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Button } from '../../ui/atoms/button/button';
import { Checkbox } from '../../ui/atoms/checkbox/checkbox';
import { FileUploader } from '../../ui/atoms/file-uploader/file-uploader';
import { openConfirmDialog } from '../../ui/organisms/confirm-dialog/confirm-dialog';

export interface ImportDialogResult {
  file: File;
  replaceEntries: boolean;
}

@Component({
  selector: 'app-import-dialog',
  imports: [MatDialogModule, Button, Checkbox, FileUploader, TranslatePipe],
  templateUrl: './import-dialog.html',
  styleUrl: './import-dialog.scss',
})
export class ImportDialog {
  private readonly dialog = inject(MatDialog);
  private readonly dialogRef = inject(MatDialogRef<ImportDialog, ImportDialogResult>);
  private readonly translate = inject(TranslateService);

  protected readonly extensions = ['.daylio', '.json'];
  protected readonly file = signal<File | null>(null);
  protected readonly fileRejected = signal(false);
  protected readonly replaceEntries = signal(false);

  protected onFileChange(file: File | null): void {
    this.file.set(file);
    this.fileRejected.set(false);
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected submit(): void {
    const file = this.file();
    if (!file) {
      return;
    }
    if (!this.replaceEntries()) {
      this.dialogRef.close({ file, replaceEntries: false });
      return;
    }
    openConfirmDialog(this.dialog, {
      title: this.translate.instant('settings.replaceEntries'),
      message: this.translate.instant('settings.replaceEntriesWarning'),
      confirmLabel: this.translate.instant('settings.import'),
      confirmColor: 'error',
    }).subscribe((confirmed) => {
      if (confirmed) {
        this.dialogRef.close({ file, replaceEntries: true });
      }
    });
  }
}
