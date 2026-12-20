import { Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private titleKey: string | undefined;

  constructor(
    private readonly title: Title,
    private readonly translate: TranslateService,
  ) {
    super();
    this.translate.onLangChange.subscribe(() => this.render());
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.titleKey = this.buildTitle(snapshot);
    this.render();
  }

  private render(): void {
    this.title.setTitle(this.titleKey ? `${this.translate.instant(this.titleKey)} - Daysktop` : 'Daysktop');
  }
}
