import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, MockInstance, vi } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { FileUploader } from '../../ui/atoms/file-uploader/file-uploader';
import { IconCacheService } from '../../ui/atoms/icon/icon-cache.service';
import { ImportDialog } from './import-dialog';

const FILE = new File(['{}'], 'backup.json');

describe('ImportDialog', () => {
  let fixture: ComponentFixture<ImportDialog>;
  const close = vi.fn();
  const confirmed = vi.fn();
  let open: MockInstance;

  beforeEach(async () => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideTranslations(),
        { provide: MatDialogRef, useValue: { close } },
        { provide: IconCacheService, useValue: { getIcon: () => Promise.resolve('') } },
      ],
    });
    fixture = TestBed.createComponent(ImportDialog);
    open = vi
      .spyOn(fixture.debugElement.injector.get(MatDialog), 'open')
      .mockImplementation(() => ({ afterClosed: () => of(confirmed()) }) as MatDialogRef<unknown>);
    await fixture.whenStable();
  });

  function importButton(): HTMLButtonElement {
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    return buttons.find((button) => button.textContent!.trim() === 'Import')!;
  }

  async function selectFile(): Promise<void> {
    fixture.debugElement.query(By.directive(FileUploader)).componentInstance.file.set(FILE);
    await fixture.whenStable();
  }

  async function checkReplaceEntries(): Promise<void> {
    fixture.nativeElement.querySelector('input[type=checkbox]').click();
    await fixture.whenStable();
  }

  it('cannot import without a file', () => {
    expect(importButton().disabled).toBe(true);
  });

  it('imports without replacing nor asking by default', async () => {
    await selectFile();
    importButton().click();
    expect(open).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledExactlyOnceWith({ file: FILE, replaceEntries: false });
  });

  it('replaces entries once confirmed', async () => {
    confirmed.mockReturnValue(true);
    await selectFile();
    await checkReplaceEntries();
    importButton().click();
    expect(open).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledExactlyOnceWith({ file: FILE, replaceEntries: true });
  });

  it('stays open when the replacement is not confirmed', async () => {
    confirmed.mockReturnValue(false);
    await selectFile();
    await checkReplaceEntries();
    importButton().click();
    expect(open).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
  });
});
