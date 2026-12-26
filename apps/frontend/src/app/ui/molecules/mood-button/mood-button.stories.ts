import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MoodButton } from './mood-button';

const meta: Meta<MoodButton> = {
  title: 'Molecules/MoodButton',
  component: MoodButton,
  tags: ['autodocs'],
  argTypes: {
    selected: { control: 'boolean' },
  },
  args: {
    moods: [{ face: 'happy', color: '#59d068' }],
    selected: false,
  },
};

export default meta;
type Story = StoryObj<MoodButton>;

export const Default: Story = {};

export const TwoMoods: Story = {
  args: {
    moods: [
      { face: 'happy', color: '#59d068' },
      { face: 'sad', color: '#ffad62' },
    ],
  },
};

export const ThreeMoods: Story = {
  args: {
    moods: [
      { face: 'very-happy', color: '#2ba597' },
      { face: 'neutral', color: '#61bec7' },
      { face: 'very-sad', color: '#e66442' },
    ],
  },
};

export const Selected: Story = {
  args: { selected: true },
};
