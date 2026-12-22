import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AiChatMessage } from './ai-chat-message';
import { Entry } from '../../../entries/entry.model';

const highlightEntry: Entry = {
  id: 1,
  localDate: '2026-10-11',
  note: 'You went hiking and slept well.',
  isFavorite: false,
  mood: { id: 2, name: 'Happy', icon: null, color: '#59d068', moodGroupId: 2 },
  activities: [],
};

const meta: Meta<AiChatMessage> = {
  title: 'Molecules/AiChatMessage',
  component: AiChatMessage,
  tags: ['autodocs'],
  args: {
    text: 'Sure! Your highlight of the current month was <entry id=1 />. You went hiking and slept well.',
    entries: [highlightEntry],
  },
};

export default meta;
type Story = StoryObj<AiChatMessage>;

export const WithEntryPill: Story = {};

export const PlainText: Story = {
  args: { text: 'AI response not yet implemented', entries: [] },
};

export const Markdown: Story = {
  args: {
    text: '### Your week\n\nA **great** week:\n\n- <entry id=1 />: hiking\n- *Good* sleep\n\n| Mood | Days |\n|---|---|\n| Happy | 5 |',
  },
};
