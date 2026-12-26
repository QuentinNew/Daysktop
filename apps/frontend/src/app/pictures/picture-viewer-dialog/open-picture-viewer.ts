import { MatDialog } from '@angular/material/dialog';
import { PictureViewerDialog, PictureViewerDialogData } from './picture-viewer-dialog';

export function openPictureViewer(dialog: MatDialog, data: PictureViewerDialogData): void {
  dialog.open(PictureViewerDialog, {
    data,
    panelClass: 'picture-viewer-dialog-panel',
    backdropClass: 'picture-viewer-dialog-backdrop',
    width: '100%',
    maxWidth: '100%',
    height: '100%',
    maxHeight: '100%',
    autoFocus: 'dialog',
    ariaLabelledBy: 'picture-viewer-name',
  });
}
