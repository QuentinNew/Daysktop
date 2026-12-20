import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { MenuButton } from '../../atoms/menu-button/menu-button';
import { Icon, IconName } from '../../atoms/icon/icon';
import { TextTile } from '../../layout/text-tile/text-tile';

export type MenubarItem = 'entries' | 'statistics' | 'calendar' | 'activities' | 'search' | 'settings';

interface MenubarEntry {
  id: MenubarItem;
  icon: IconName;
}

const MENUBAR_ENTRIES: MenubarEntry[] = [
  { id: 'entries', icon: 'list' },
  { id: 'statistics', icon: 'chart-dots' },
  { id: 'calendar', icon: 'calendar-week' },
  { id: 'activities', icon: 'run' },
  { id: 'settings', icon: 'settings' },
];

@Component({
  selector: 'app-menubar',
  imports: [MenuButton, Icon, TextTile, TranslatePipe],
  templateUrl: './menubar.html',
  styleUrl: './menubar.scss',
})
export class Menubar {
  readonly selected = input<MenubarItem | undefined>();
  readonly width = input(480);
  readonly itemSelect = output<MenubarItem>();

  protected readonly entries = MENUBAR_ENTRIES;
}
