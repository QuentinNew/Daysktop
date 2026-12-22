import { Component, input, output } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

@Component({
  selector: 'app-tabs',
  imports: [Icon],
  templateUrl: './tabs.html',
  styleUrl: './tabs.scss',
})
export class Tabs {
  readonly labels = input.required<string[]>();
  readonly icons = input<(IconName | null)[]>([]);
  readonly selected = input(0);
  /** Shares the whole width between the tabs. */
  readonly fullWidth = input(false);
  readonly selectedChange = output<number>();
}
