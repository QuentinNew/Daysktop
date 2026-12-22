import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { IconCacheService } from '../../ui/atoms/icon/icon-cache.service';
import { Song } from '../song.model';
import { songAudioUrl } from '../songs.service';
import { SongPickerDialog, SongPickerDialogData } from './song-picker-dialog';

const CURSE: Song = {
  id: 1,
  name: 'Curse',
  source: 'Kaname Date',
  picture: 'curse.png',
  zoom: 1,
  focalX: 50,
  focalY: 50,
  startTime: 0,
  audioPath: 'curse.mp3',
  hasAudio: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  months: [],
};

describe('SongPickerDialog before the songs are loaded', () => {
  let audio: HTMLAudioElement;

  beforeEach(() => {
    // Missing from jsdom.
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
    audio = document.createElement('audio');
    vi.stubGlobal('Audio', function () {
      return audio;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function open(data: SongPickerDialogData): HTMLElement {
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
    const fixture = TestBed.createComponent(SongPickerDialog);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('shows the form of the edited song with its audio', () => {
    const dialog = open({ year: 2026, month: 1, song: CURSE });
    expect(dialog.querySelector('.song-picker-dialog__new-buttons')).toBeNull();
    expect(dialog.querySelector<HTMLInputElement>('.song-picker-dialog__form input')!.value).toBe('Curse');
    expect(audio.getAttribute('src')).toBe(songAudioUrl(CURSE));
  });

  it('shows the new song button without an edited song', () => {
    const dialog = open({ year: 2026, month: 1 });
    expect(dialog.querySelector('.song-picker-dialog__new-buttons')).not.toBeNull();
  });
});
