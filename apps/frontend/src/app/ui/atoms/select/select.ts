import { Component, input, output } from '@angular/core';
import { MatSelectModule } from '@angular/material/select';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

@Component({
  selector: 'app-select',
  imports: [MatSelectModule],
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
}
