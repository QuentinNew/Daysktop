import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AiChatSteps } from './ai-chat-steps';

const meta: Meta<AiChatSteps> = {
  title: 'Molecules/AiChatSteps',
  component: AiChatSteps,
  tags: ['autodocs'],
  args: {
    steps: [
      { type: 'thought', text: 'The user asks about a day: I need its entry.' },
      { type: 'tool', name: 'get_entries_by_date', arguments: '{"date":"2026-10-10"}' },
      { type: 'thought', text: 'The entry has a mood: I can answer.' },
    ],
  },
};

export default meta;
type Story = StoryObj<AiChatSteps>;

export const Default: Story = {};
