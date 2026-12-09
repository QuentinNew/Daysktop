import type { Meta, StoryObj } from '@storybook/angular-vite';
import { EntryPill } from './entry-pill';

const meta: Meta<EntryPill> = {
  title: 'Molecules/EntryPill',
  component: EntryPill,
  tags: ['autodocs'],
  argTypes: {
    face: {
      control: 'select',
      options: ['very-happy', 'happy', 'neutral', 'sad', 'very-sad'],
    },
    color: { control: 'color' },
  },
  args: {
    date: new Date(2026, 9, 11),
    face: 'happy',
    color: '#59d068',
  },
};

export default meta;
type Story = StoryObj<EntryPill>;

export const Default: Story = {};
