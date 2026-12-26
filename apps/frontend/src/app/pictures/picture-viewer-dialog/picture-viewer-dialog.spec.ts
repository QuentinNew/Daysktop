import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { SongPlayback } from '../../songs/song-playback';
import { Picture } from '../picture.model';
import { PictureViewerDialog } from './picture-viewer-dialog';

const picture = (id: number, type: Picture['type'] = 'IMAGE'): Picture => ({
  id,
  type,
  takenAt: `2026-05-10T0${id}:30:00.000Z`,
  name: `${id}.jpg`,
  folder: 'D:\\Photos',
});

describe('PictureViewerDialog', () => {
  let fixture: ComponentFixture<PictureViewerDialog>;
  let page: HTMLElement;
  const close = vi.fn();
  const playback = { suspend: vi.fn(), resume: vi.fn() };

  function open(pictures: Picture[], index = 0): void {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslations(),
        { provide: MAT_DIALOG_DATA, useValue: { pictures, index } },
        { provide: MatDialogRef, useValue: { close } },
        { provide: SongPlayback, useValue: playback },
      ],
    });
    fixture = TestBed.createComponent(PictureViewerDialog);
    page = fixture.nativeElement;
    fixture.detectChanges();
  }

  beforeEach(() => vi.clearAllMocks());

  const source = () => page.querySelector('.picture-viewer__media')?.getAttribute('src');
  const position = () => page.querySelector('.picture-viewer__position')!.textContent;

  function click(label: string): void {
    page.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click();
    fixture.detectChanges();
  }

  function press(key: string): void {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    fixture.detectChanges();
  }

  it('loops in both directions with the buttons and the arrow keys', () => {
    open([picture(1), picture(2), picture(3)], 2);
    expect(position()).toBe('3 / 3');

    click('Next picture');
    expect(source()).toBe('/api/pictures/1/file');
    press('ArrowLeft');
    expect(source()).toBe('/api/pictures/3/file');
    press('ArrowRight');
    click('Previous picture');
    expect(source()).toBe('/api/pictures/3/file');
  });

  it('has no arrows for a single picture', () => {
    open([picture(1)]);
    expect(page.querySelector('[aria-label="Next picture"]')).toBeNull();
  });

  it('shows the name, folder and date on demand, and opens the folder', () => {
    open([picture(1)]);
    const info = page.querySelector('.picture-viewer__info')!;
    expect(info.classList).not.toContain('picture-viewer__info--open');

    click('Information');
    expect(info.classList).toContain('picture-viewer__info--open');
    expect(info.textContent).toContain('1.jpg');
    expect(info.textContent).toContain('D:\\Photos');
    expect(info.textContent).toContain('May 10, 2026');
    expect(info.textContent).not.toContain('1:30');

    info.querySelector<HTMLButtonElement>('[title="Open folder"]')!.click();
    TestBed.inject(HttpTestingController).expectOne({ method: 'POST', url: '/api/pictures/1/show-in-folder' });
  });

  it('says when a video cannot be played, until another picture is shown', () => {
    open([picture(1, 'VIDEO'), picture(2)]);
    // jsdom has no video: its width is 0, like a video in an unsupported format.
    page.querySelector('video')!.dispatchEvent(new Event('loadedmetadata'));
    fixture.detectChanges();
    expect(page.querySelector('[role=alert]')!.textContent).toContain("This video can't be played.");

    click('Next picture');
    expect(page.querySelector('[role=alert]')).toBeNull();
    expect(source()).toBe('/api/pictures/2/file');
  });

  it('pauses the music once a video plays, and resumes it on close', () => {
    open([picture(1, 'VIDEO')]);
    expect(playback.suspend).not.toHaveBeenCalled();
    const video = page.querySelector('video')!;
    video.dispatchEvent(new Event('play'));
    video.dispatchEvent(new Event('play'));
    expect(playback.suspend).toHaveBeenCalledTimes(1);

    fixture.destroy();
    expect(playback.resume).toHaveBeenCalledTimes(1);
  });

  it('leaves the music alone when no video was played', () => {
    open([picture(1)]);
    fixture.destroy();
    expect(playback.resume).not.toHaveBeenCalled();
  });

  it('closes with a click around the picture, not on it', () => {
    open([picture(1)]);
    page.querySelector<HTMLElement>('.picture-viewer__media')!.click();
    expect(close).not.toHaveBeenCalled();
    page.querySelector<HTMLElement>('.picture-viewer__stage')!.click();
    expect(close).toHaveBeenCalled();
  });
});
