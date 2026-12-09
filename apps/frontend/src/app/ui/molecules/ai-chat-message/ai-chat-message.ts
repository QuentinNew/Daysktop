import { Component, computed, input, output } from '@angular/core';
import { Entry } from '../../../entries/entry.model';
import { EntryViewModel, toEntryViewModel } from '../../../entries/entry-view-model';
import { EntryPill } from '../entry-pill/entry-pill';

interface ChatSegment {
  text: string;
  entry: EntryViewModel | null;
}

const ENTRY_TAG = /<entry\s+id=(\d+)\s*\/>/g;

@Component({
  selector: 'app-ai-chat-message',
  imports: [EntryPill],
  templateUrl: './ai-chat-message.html',
  styleUrl: './ai-chat-message.scss',
})
export class AiChatMessage {
  readonly text = input.required<string>();
  readonly entries = input<Entry[]>([]);

  readonly entrySelect = output<EntryViewModel>();

  protected readonly segments = computed<ChatSegment[]>(() => {
    const entries = this.entries();
    const text = this.text();
    const segments: ChatSegment[] = [];
    let lastIndex = 0;

    for (const match of text.matchAll(ENTRY_TAG)) {
      if (match.index > lastIndex) {
        segments.push({ text: text.slice(lastIndex, match.index), entry: null });
      }
      const entry = entries.find((candidate) => candidate.id === Number(match[1]));
      if (entry) {
        segments.push({ text: '', entry: toEntryViewModel(entry) });
      }
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) {
      segments.push({ text: text.slice(lastIndex), entry: null });
    }

    return segments;
  });
}
