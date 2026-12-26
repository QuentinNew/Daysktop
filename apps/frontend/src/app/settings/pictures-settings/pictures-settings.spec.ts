import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { SettingsNotification } from '../settings-notification';
import { SettingsService } from '../settings.service';
import { PicturesSettings } from './pictures-settings';

describe('PicturesSettings', () => {
  let fixture: ComponentFixture<PicturesSettings>;
  let http: HttpTestingController;
  let notifications: SettingsNotification[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslations()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PicturesSettings);
    notifications = [];
    fixture.componentInstance.notify.subscribe((notification) => notifications.push(notification));
  });

  afterEach(() => http.verify());

  async function load(folder: string | null, count = 0): Promise<void> {
    http.expectOne('/api/pictures/folder').flush({ folder, count });
    await fixture.whenStable();
  }

  function click(label: string): void {
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    buttons.find((button) => button.textContent!.trim() === label)!.click();
  }

  const checkbox = () => fixture.nativeElement.querySelector('input[type=checkbox]') as HTMLInputElement;

  it('saves the typed folder and shows how many pictures were found', async () => {
    await load(null);
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'D:\\Photos';
    input.dispatchEvent(new Event('input'));
    click('Save');
    const save = http.expectOne({ method: 'PUT', url: '/api/pictures/folder' });
    expect(save.request.body).toEqual({ folder: 'D:\\Photos' });
    save.flush({ folder: 'D:\\Photos', count: 1 });

    expect(notifications).toEqual([
      { variant: 'success', titleKey: 'settings.pictures.found.one', params: { count: 1 } },
    ]);
  });

  it('reports a folder that cannot be found and keeps the last count', async () => {
    await load('D:\\Photos', 12);
    click('Rescan');
    http.expectOne('/api/pictures/rescan').flush(null, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect(notifications).toEqual([{ variant: 'error', titleKey: 'settings.pictures.folderNotFound' }]);
    expect(fixture.nativeElement.textContent).toContain('12 pictures and videos found');
  });

  it('cannot rescan without a folder, even after an import', async () => {
    await load(null);
    click('Rescan');
    fixture.componentInstance.rescanAfterImport();
    http.expectNone('/api/pictures/rescan');
  });

  it('rescans after an import without replacing its notification', async () => {
    await load('D:\\Photos', 1);
    fixture.componentInstance.rescanAfterImport();
    http.expectOne('/api/pictures/rescan').flush({ folder: 'D:\\Photos', count: 3 });
    await fixture.whenStable();

    expect(notifications).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('3 pictures and videos found');
  });

  it('puts the calendar option back when it cannot be saved', async () => {
    await load('D:\\Photos', 1);
    checkbox().click();
    await fixture.whenStable();
    http.expectOne('/api/settings').flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    expect(checkbox().checked).toBe(false);
    expect(TestBed.inject(SettingsService).extendCalendarToPictures).toBe(false);
  });

  it('puts the calendar option back when two changes in a row cannot be saved', async () => {
    await load('D:\\Photos', 1);
    checkbox().click();
    await fixture.whenStable();
    checkbox().click();
    await fixture.whenStable();
    for (const save of http.match('/api/settings')) {
      save.flush(null, { status: 500, statusText: 'Error' });
    }
    await fixture.whenStable();

    expect(checkbox().checked).toBe(false);
  });
});
