import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { MediaPickerDialog } from './media-picker-dialog';

function media(id: number, name: string, type: string) {
  return { id, name, type, picture: `${id}.png`, zoom: 1, focalX: 50, focalY: 50, createdAt: '2026-01-01', updatedAt: '2026-01-01', months: [] };
}

describe('MediaPickerDialog groups', () => {
  let fixture: ComponentFixture<MediaPickerDialog>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    Element.prototype.scrollTo = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslations(),
        { provide: MAT_DIALOG_DATA, useValue: { year: 2026, month: 1 } },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(MediaPickerDialog);
    page = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/media').flush([
      media(1, 'Persona 3', 'GAME'),
      media(2, 'Tetris', 'GAME'),
      media(3, 'Persona The Movie', 'SERIE'),
    ]);
    http.expectOne('/api/media-groups').flush([{ id: 1, name: 'Atlus', pattern: 'persona' }]);
    fixture.detectChanges();
  });

  const names = () =>
    [...page.querySelectorAll('.media-card__name, .media-mosaic-card__name')].map((el) => el.textContent!.trim());
  const click = (selector: string, text = '') => {
    [...page.querySelectorAll<HTMLElement>(selector)].find((el) => el.textContent!.includes(text))!.click();
    fixture.detectChanges();
  };
  const type = (selector: string, value: string, index = 0) => {
    const input = page.querySelectorAll<HTMLInputElement>(selector)[index];
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const buttons = (selector: string) => [...page.querySelectorAll<HTMLButtonElement>(`${selector} button`)];

  it('shows the groups in place of their media in the first tab only', () => {
    expect(names()).toEqual(['Atlus', 'Tetris']);
    click('.tabs__tab', 'Games');
    expect(names()).toEqual(['Persona 3', 'Tetris']);
  });

  it('searches the media of the groups, after the groups with a matching name', () => {
    type('app-search-bar input', 'persona');
    expect(names()).toEqual(['Persona 3', 'Persona The Movie']);
    type('app-search-bar input', 't');
    expect(names()).toEqual(['Atlus', 'Tetris', 'Persona The Movie']);
  });

  it('opens a group to pick one of its media, and goes back', () => {
    click('.media-picker-dialog__group');
    expect(names()).toEqual(['Persona 3', 'Persona The Movie']);
    const select = buttons('.media-picker-dialog__actions')[1];
    expect(select.disabled).toBe(true);
    click('app-media-card', 'Persona 3');
    expect(select.disabled).toBe(false);

    click('.media-picker-dialog__group-header button');
    expect(names()).toEqual(['Atlus', 'Tetris']);
  });

  it('previews the media of a new group while typing its regex, and saves it', () => {
    click('.media-picker-dialog__new-buttons app-button', 'New Group');
    const save = () => buttons('.media-picker-dialog__form-actions').at(-1)!;
    expect(names()).toEqual([]);

    type('.media-picker-dialog__form input', 'Puzzles');
    type('.media-picker-dialog__form input', '(', 1);
    expect(page.querySelector('[role="alert"]')).not.toBeNull();
    expect(save().disabled).toBe(true);

    type('.media-picker-dialog__form input', 'tetris', 1);
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(names()).toEqual(['Tetris']);

    save().click();
    fixture.detectChanges();
    const main = page.querySelector<HTMLElement>('.media-picker-dialog__main')!;
    expect(main.inert).toBe(true);
    const request = http.expectOne({ method: 'POST', url: '/api/media-groups' });
    expect(request.request.body).toEqual({ name: 'Puzzles', pattern: 'tetris' });
    request.flush({ id: 2, name: 'Puzzles', pattern: 'tetris' });
    fixture.detectChanges();
    expect(main.inert).toBe(false);
    click('.media-picker-dialog__group-header button');
    expect(names()).toEqual(['Atlus', 'Puzzles']);
  });
});
