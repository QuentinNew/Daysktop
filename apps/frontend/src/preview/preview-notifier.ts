import {
  ApplicationRef,
  Component,
  EnvironmentInjector,
  Injectable,
  ViewEncapsulation,
  createComponent,
  inject,
  signal,
} from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Language } from '../app/i18n/translations';
import { Notification } from '../app/ui/organisms/notification/notification';

const VISIBLE_MS = 5000;

const MESSAGES = {
  readOnly: {
    en: 'No modification can be done in preview mode',
    fr: 'Aucune modification possible en mode aperçu',
  },
  unavailable: {
    en: 'Not available in preview mode',
    fr: 'Non disponible en mode aperçu',
  },
} satisfies Record<string, Record<Language, string>>;

@Component({
  selector: 'app-preview-notification',
  imports: [Notification],
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (message(); as message) {
      <app-notification variant="error" [title]="message" />
    }
  `,
  // Pages also notify that the refused request failed: only the preview message is useful.
  styles: `
    app-preview-notification {
      position: fixed;
      bottom: 92px;
      right: 16px;
      z-index: 1100;
    }
    app-notification:not(app-preview-notification app-notification) {
      display: none !important;
    }
  `,
})
class PreviewNotification {
  readonly message = signal('');
}

@Injectable({ providedIn: 'root' })
export class PreviewNotifier {
  private readonly appRef = inject(ApplicationRef);
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly translate = inject(TranslateService);

  private notification: PreviewNotification | null = null;
  private hideTimer?: ReturnType<typeof setTimeout>;

  notify(message: keyof typeof MESSAGES): void {
    this.notification ??= this.mount();
    this.notification.message.set(MESSAGES[message][this.translate.currentLang() as Language]);
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.notification?.message.set(''), VISIBLE_MS);
  }

  private mount(): PreviewNotification {
    const component = createComponent(PreviewNotification, { environmentInjector: this.environmentInjector });
    this.appRef.attachView(component.hostView);
    document.body.append(component.location.nativeElement);
    return component.instance;
  }
}
