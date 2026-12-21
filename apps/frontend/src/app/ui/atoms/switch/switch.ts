import { Component, input, model } from '@angular/core';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

@Component({
  selector: 'app-switch',
  imports: [MatSlideToggleModule],
  templateUrl: './switch.html',
  styleUrl: './switch.scss',
})
export class Switch {
  readonly label = input.required<string>();
  readonly checked = model(false);
  readonly disabled = input(false);
}
