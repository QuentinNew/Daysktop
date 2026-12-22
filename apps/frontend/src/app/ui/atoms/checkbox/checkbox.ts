import { Component, input, model } from '@angular/core';

@Component({
  selector: 'app-checkbox',
  templateUrl: './checkbox.html',
  styleUrl: './checkbox.scss',
})
export class Checkbox {
  readonly label = input.required<string>();
  readonly checked = model(false);
  readonly disabled = input(false);
}
