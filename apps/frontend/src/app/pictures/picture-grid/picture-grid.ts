import { Component, computed, inject, input, output } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Icon } from '../../ui/atoms/icon/icon';
import { TextTile } from '../../ui/layout/text-tile/text-tile';
import { pictureFileUrl } from '../picture-file-url';
import { Picture } from '../picture.model';

@Component({
  selector: 'app-picture-grid',
  imports: [Icon, TextTile],
  templateUrl: './picture-grid.html',
  styleUrl: './picture-grid.scss',
})
export class PictureGrid {
  private readonly translate = inject(TranslateService);

  readonly pictures = input.required<Picture[]>();
  /** Shown on top when no entry already shows it. */
  readonly date = input<Date | null>(null);

  /** Index of the pressed picture. */
  readonly pictureSelect = output<number>();

  protected readonly fileUrl = pictureFileUrl;

  protected readonly formattedDate = computed(() => {
    const date = this.date();
    return date && new Intl.DateTimeFormat(this.translate.currentLang()!, { dateStyle: 'long' }).format(date);
  });
}
