import { Component, input, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ChatStep } from '../../../ai/ai-chat.service';
import { Icon } from '../../atoms/icon/icon';

/** The thoughts and tool calls behind an AI reply, hidden behind a "..." button. */
@Component({
  selector: 'app-ai-chat-steps',
  imports: [Icon, TranslatePipe],
  templateUrl: './ai-chat-steps.html',
  styleUrl: './ai-chat-steps.scss',
})
export class AiChatSteps {
  readonly steps = input.required<ChatStep[]>();

  protected readonly expanded = signal(false);
}
