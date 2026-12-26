import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable, finalize } from 'rxjs';
import { PicturesFolder } from '../../pictures/picture.model';
import { PicturesService } from '../../pictures/pictures.service';
import { Button } from '../../ui/atoms/button/button';
import { Checkbox } from '../../ui/atoms/checkbox/checkbox';
import { TextField } from '../../ui/atoms/text-field/text-field';
import { SettingsNotification } from '../settings-notification';
import { SettingsService } from '../settings.service';

@Component({
  selector: 'app-pictures-settings',
  imports: [Button, Checkbox, TextField, TranslatePipe],
  templateUrl: './pictures-settings.html',
  styleUrl: './pictures-settings.scss',
})
export class PicturesSettings {
  private readonly picturesService = inject(PicturesService);
  private readonly settingsService = inject(SettingsService);

  readonly notify = output<SettingsNotification>();

  protected readonly folder = signal('');
  protected readonly saved = signal<PicturesFolder>({ folder: null, count: 0 });
  protected readonly scanning = signal(false);
  protected readonly extendCalendar = signal(this.settingsService.extendCalendarToPictures);

  constructor() {
    this.picturesService.loadFolder().subscribe({
      next: (saved) => this.show(saved),
      error: () => this.notify.emit({ variant: 'error', titleKey: 'settings.pictures.loadFailed' }),
    });
  }

  protected save(): void {
    this.scan(this.picturesService.saveFolder(this.folder()), (saved) => {
      this.show(saved);
      this.notifyCount(saved);
    });
  }

  protected rescan(): void {
    this.scan(this.picturesService.rescan(), (saved) => {
      this.saved.set(saved);
      this.notifyCount(saved);
    });
  }

  rescanAfterImport(): void {
    if (this.saved().folder !== null) {
      this.scan(this.picturesService.rescan(), (saved) => this.saved.set(saved));
    }
  }

  protected changeExtendCalendar(extendCalendarToPictures: boolean): void {
    this.extendCalendar.set(extendCalendarToPictures);
    this.settingsService.saveExtendCalendarToPictures(extendCalendarToPictures).subscribe({
      error: () => {
        this.extendCalendar.set(this.settingsService.extendCalendarToPictures);
        this.notify.emit({ variant: 'error', titleKey: 'settings.pictures.optionSaveFailed' });
      },
    });
  }

  private scan(request: Observable<PicturesFolder>, onSuccess: (saved: PicturesFolder) => void): void {
    this.scanning.set(true);
    request.pipe(finalize(() => this.scanning.set(false))).subscribe({
      next: onSuccess,
      error: ({ status }: HttpErrorResponse) =>
        this.notify.emit({
          variant: 'error',
          titleKey: status === 400 ? 'settings.pictures.folderNotFound' : 'settings.pictures.scanFailed',
        }),
    });
  }

  private show(saved: PicturesFolder): void {
    this.saved.set(saved);
    this.folder.set(saved.folder ?? '');
  }

  private notifyCount({ folder, count }: PicturesFolder): void {
    this.notify.emit(
      folder === null
        ? { variant: 'success', titleKey: 'settings.pictures.turnedOff' }
        : {
            variant: 'success',
            titleKey: count === 1 ? 'settings.pictures.found.one' : 'settings.pictures.found.other',
            params: { count },
          },
    );
  }
}
