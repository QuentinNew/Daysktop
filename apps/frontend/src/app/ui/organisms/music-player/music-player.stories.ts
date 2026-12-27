import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MusicPlayer } from './music-player';

const meta: Meta<MusicPlayer> = {
  title: 'Organisms/MusicPlayer',
  component: MusicPlayer,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 288px; padding: 16px 16px 16px 56px;">
        <app-music-player
          [song]="song"
          [playing]="playing"
          [currentTime]="currentTime"
          [duration]="duration"
          [audioMissing]="audioMissing"
          [editable]="editable"
          (addClick)="addClick($event)"
          (editClick)="editClick($event)"
          (removeClick)="removeClick($event)"
          (playToggle)="playing = !playing; playToggle($event)"
          (seek)="currentTime = $event; seek($event)"
        />
      </div>`,
  }),
  args: {
    song: {
      name: 'Song name',
      source: 'source',
      picture: 'https://picsum.photos/id/1025/300/300',
      zoom: 1,
      focalX: 50,
      focalY: 50,
    },
    playing: false,
    currentTime: 0,
    duration: 154,
    audioMissing: false,
    editable: true,
  },
  argTypes: {
    currentTime: { control: { type: 'range', min: 0, max: 154, step: 1 } },
  },
};

export default meta;
type Story = StoryObj<MusicPlayer>;

export const AddState: Story = {
  args: { song: null },
};

export const Paused: Story = {};

export const Playing: Story = {
  args: { playing: true, currentTime: 42 },
};

export const NotEditable: Story = {
  args: { editable: false },
};

export const AudioMissing: Story = {
  args: { audioMissing: true },
};
