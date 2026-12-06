import { Component, input } from '@angular/core';

export type ChatMessageAlign = 'left' | 'right';

@Component({
  selector: 'app-chat-message',
  templateUrl: './chat-message.html',
  styleUrl: './chat-message.scss',
  host: {
    '[class.chat-message--right]': "align() === 'right'",
  },
})
export class ChatMessage {
  readonly align = input<ChatMessageAlign>('right');
}
