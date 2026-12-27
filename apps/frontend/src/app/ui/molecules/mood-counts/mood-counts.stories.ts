import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MoodCounts } from './mood-counts';

const meta: Meta<MoodCounts> = {
  title: 'Molecules/MoodCounts',
  component: MoodCounts,
  tags: ['autodocs'],
  args: {
    moods: [
      { id: 1, name: 'Radiant', face: 'very-happy', color: '#2ba597', count: 250 },
      { id: 2, name: 'Good', face: 'happy', color: '#59d068', count: 80 },
      { id: 3, name: 'Okay', face: 'neutral', color: '#61bec7', count: 20 },
      { id: 4, name: 'Down', face: 'sad', color: '#ffad62', count: 3 },
      { id: 5, name: 'Angry', face: 'very-sad', color: '#e66442', count: 0 },
    ],
  },
};

export default meta;
type Story = StoryObj<MoodCounts>;

export const Default: Story = {};
