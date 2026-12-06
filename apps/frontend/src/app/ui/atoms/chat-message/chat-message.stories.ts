import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ChatMessage } from './chat-message';

const meta: Meta<ChatMessage> = {
  title: 'Atoms/ChatMessage',
  component: ChatMessage,
  tags: ['autodocs'],
  argTypes: {
    align: { control: 'select', options: ['left', 'right'] },
  },
  args: {
    align: 'right',
  },
  render: (args) => ({
    props: args,
    template: `<app-chat-message [align]="align">What was my highlight of the month?</app-chat-message>`,
  }),
};

export default meta;
type Story = StoryObj<ChatMessage>;

export const RightAligned: Story = {
  args: { align: 'right' },
};

export const LeftAligned: Story = {
  args: { align: 'left' },
};
