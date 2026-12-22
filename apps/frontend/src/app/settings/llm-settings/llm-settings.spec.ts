import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { provideTranslations } from '../../i18n/translations';
import { IconCacheService } from '../../ui/atoms/icon/icon-cache.service';
import { SettingsNotification } from '../settings-notification';
import { LlmSettings } from './llm-settings';

const SAVED = { baseUrl: 'http://localhost:11434/v1', model: 'qwen', hasApiKey: true };

describe('LlmSettings', () => {
  let fixture: ComponentFixture<LlmSettings>;
  let http: HttpTestingController;
  let notifications: SettingsNotification[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslations(),
        { provide: IconCacheService, useValue: { getIcon: () => Promise.resolve('') } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LlmSettings);
    notifications = [];
    fixture.componentInstance.notify.subscribe((notification) => notifications.push(notification));
  });

  afterEach(() => http.verify());

  async function load(saved: object): Promise<void> {
    http.expectOne('/api/settings/llm').flush(saved);
    await fixture.whenStable();
  }

  function click(label: string): void {
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    buttons.find((button) => button.textContent!.trim() === label)!.click();
  }

  async function type(index: number, value: string): Promise<void> {
    const input = fixture.nativeElement.querySelectorAll('input')[index] as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('keeps the saved API key when saving other changes', async () => {
    await load(SAVED);
    await type(1, 'other');
    click('Save');
    const { request } = http.expectOne({ method: 'PUT', url: '/api/settings/llm' });
    expect(request.body).toEqual({ baseUrl: SAVED.baseUrl, model: 'other' });
  });

  it('does not keep the saved API key for another server', async () => {
    await load(SAVED);
    await type(0, 'https://example.com/v1');
    click('Test connection');
    const { request } = http.expectOne('/api/ai/test-connection');
    expect(request.body.apiKey).toBeNull();
  });

  it('sends null to remove the saved API key', async () => {
    await load(SAVED);
    fixture.nativeElement.querySelector('[aria-label="Remove key"]').click();
    click('Save');
    const { request } = http.expectOne({ method: 'PUT', url: '/api/settings/llm' });
    expect(request.body.apiKey).toBeNull();
  });

  it('cannot save or test without a URL and a model', async () => {
    await load({ baseUrl: null, model: null, hasApiKey: false });
    click('Save');
    click('Test connection');
    http.expectNone('/api/ai/test-connection');
    expect(notifications).toEqual([]);
  });

  it('explains why the connection test failed', async () => {
    await load(SAVED);
    click('Test connection');
    http
      .expectOne('/api/ai/test-connection')
      .flush({ code: 'llmError', message: 'model not found' }, { status: 502, statusText: 'Bad Gateway' });
    expect(notifications).toEqual([
      {
        variant: 'error',
        titleKey: 'settings.ai.connectionFailed',
        subtext: 'The LLM returned an error: model not found',
      },
    ]);
  });
});
