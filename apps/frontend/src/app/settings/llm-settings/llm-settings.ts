import { Component, computed, inject, output, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { aiErrorMessage } from '../../ai/ai-error';
import { Button } from '../../ui/atoms/button/button';
import { TextField } from '../../ui/atoms/text-field/text-field';
import { LlmSettingsService, LlmSettingsUpdate, SavedLlmSettings } from '../llm-settings.service';
import { SettingsNotification } from '../settings-notification';

@Component({
  selector: 'app-llm-settings',
  imports: [Button, TextField, TranslatePipe],
  templateUrl: './llm-settings.html',
  styleUrl: './llm-settings.scss',
})
export class LlmSettings {
  private readonly llmSettingsService = inject(LlmSettingsService);
  private readonly translate = inject(TranslateService);

  readonly notify = output<SettingsNotification>();

  protected readonly baseUrl = signal('');
  protected readonly model = signal('');
  protected readonly apiKey = signal('');
  /** Whether a saved API key exists and is not marked for removal. */
  protected readonly keepsSavedKey = signal(false);
  protected readonly testing = signal(false);

  protected readonly complete = computed(() => this.baseUrl().trim() !== '' && this.model().trim() !== '');

  constructor() {
    this.llmSettingsService.load().subscribe({
      next: (saved) => this.show(saved),
      error: () => this.notify.emit({ variant: 'error', titleKey: 'settings.ai.loadFailed' }),
    });
  }

  protected removeApiKey(): void {
    this.apiKey.set('');
    this.keepsSavedKey.set(false);
  }

  protected save(): void {
    this.llmSettingsService.save(this.formValue()).subscribe({
      next: (saved) => {
        this.show(saved);
        this.notify.emit({ variant: 'success', titleKey: 'settings.ai.saved' });
      },
      error: () => this.notify.emit({ variant: 'error', titleKey: 'settings.ai.saveFailed' }),
    });
  }

  protected test(): void {
    this.testing.set(true);
    this.llmSettingsService
      .test(this.formValue())
      .pipe(finalize(() => this.testing.set(false)))
      .subscribe({
        next: () => this.notify.emit({ variant: 'success', titleKey: 'settings.ai.connectionSuccessful' }),
        error: (error) =>
          this.notify.emit({
            variant: 'error',
            titleKey: 'settings.ai.connectionFailed',
            subtext: aiErrorMessage(this.translate, error),
          }),
      });
  }

  private formValue(): LlmSettingsUpdate {
    const settings = { baseUrl: this.baseUrl().trim(), model: this.model().trim() };
    const apiKey = this.apiKey().trim();
    if (apiKey === '' && this.keepsSavedKey()) {
      return settings;
    }
    return { ...settings, apiKey: apiKey || null };
  }

  private show(saved: SavedLlmSettings): void {
    this.baseUrl.set(saved.baseUrl ?? '');
    this.model.set(saved.model ?? '');
    this.apiKey.set('');
    this.keepsSavedKey.set(saved.hasApiKey);
  }
}
