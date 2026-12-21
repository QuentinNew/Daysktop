import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { Entry } from '../../../entries/entry.model';
import { EntryViewModel } from '../../../entries/entry-view-model';
import { EntryPill } from '../entry-pill/entry-pill';
import { ChatNode, parseChatMarkdown } from './chat-markdown';

@Component({
  selector: 'app-ai-chat-message',
  imports: [EntryPill, NgTemplateOutlet],
  templateUrl: './ai-chat-message.html',
  styleUrl: './ai-chat-message.scss',
})
export class AiChatMessage {
  readonly text = input.required<string>();
  readonly entries = input<Entry[]>([]);

  readonly entrySelect = output<EntryViewModel>();

  protected readonly nodes = computed(() => parseChatMarkdown(this.text(), this.entries()));

  /** Gives the recursive template its type. */
  protected asNodes(nodes: unknown): ChatNode[] {
    return nodes as ChatNode[];
  }
}
