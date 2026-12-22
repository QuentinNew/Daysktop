import { Component, computed, input, output } from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import { Icon, IconName } from '../icon/icon';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  icon?: IconName;
}

@Component({
  selector: 'app-select',
  imports: [MatSelectModule, Icon],
  templateUrl: './select.html',
  styleUrl: './select.scss',
})
export class Select<T extends string = string> {
  readonly options = input.required<SelectOption<T>[]>();
  readonly value = input.required<T>();
  /** Accessible name, since the component has no visible label of its own. */
  readonly label = input.required<string>();
  readonly disabled = input(false);

  readonly valueChange = output<T>();

  protected readonly selected = computed(() => this.options().find((option) => option.value === this.value()));
}
