import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { IconCacheService } from '../../ui/atoms/icon/icon-cache.service';
import { Media } from '../media.model';
import { MediaPickerDialog, MediaPickerDialogData } from './media-picker-dialog';

const ARCANE: Media = {
  id: 1,
  name: 'Arcane',
  picture: 'arcane.png',
  type: 'SERIE',
  zoom: 1,
  focalX: 50,
  focalY: 50,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  months: [],
};

describe('MediaPickerDialog before the media are loaded', () => {
  // Missing from jsdom.
  beforeEach(() => vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }));
  afterEach(() => vi.unstubAllGlobals());

  function open(data: MediaPickerDialogData): HTMLElement {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslations(),
        { provide: IconCacheService, useValue: { getIcon: () => Promise.resolve('') } },
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(MediaPickerDialog);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('shows the form of the edited media', () => {
    const dialog = open({ year: 2026, month: 1, media: ARCANE });
    expect(dialog.querySelector('.media-picker-dialog__new-buttons')).toBeNull();
    expect(dialog.querySelector<HTMLInputElement>('.media-picker-dialog__form input')!.value).toBe('Arcane');
  });

  it('shows the new media buttons without an edited media', () => {
    const dialog = open({ year: 2026, month: 1 });
    expect(dialog.querySelector('.media-picker-dialog__new-buttons')).not.toBeNull();
  });
});
