import { ChatReply } from '../../app/ai/ai-chat.service';
import { ENTRIES } from './entries';

function entryTag(date: string): string {
  const entry = ENTRIES.find(({ localDate }) => localDate.startsWith(date));
  return `<entry id=${entry!.id} />`;
}

export const CHAT_REPLY: ChatReply = {
  steps: [
    { type: 'thought', text: 'I need the best days of the diary: let me search the entries with the mood "Radiant".' },
    { type: 'tool', name: 'search_entries', arguments: '{"mood":"Radiant","from":"2026-10-01","to":"2026-12-31"}' },
  ],
  text: `This is a preview: I always give this same example, whatever you ask. In the real app, I am connected to the LLM of your choice and I read your diary to answer.

**What were my best days?**

- The Halloween roller coasters with your friends on ${entryTag('2026-10-31')}
- *Cyrano* at the theatre with Noah on ${entryTag('2026-11-14')}
- Christmas Eve with your family on ${entryTag('2026-12-24')}

Click a date to open its entry.`,
};
