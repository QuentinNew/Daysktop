import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MoodGraph, MoodGraphPoint } from './mood-graph';

const points: MoodGraphPoint[] = Array.from({ length: 52 }, (_, week) => ({
  from: new Date(2026, 0, 1 + week * 7),
  to: new Date(2026, 0, 7 + week * 7),
  level: 2 + Math.sin(week / 3),
}));

const meta: Meta<MoodGraph> = {
  title: 'Organisms/MoodGraph',
  component: MoodGraph,
  tags: ['autodocs'],
  args: {
    year: 2026,
    points,
    levels: [
      { face: 'very-happy', color: '#2ba597' },
      { face: 'happy', color: '#59d068' },
      { face: 'neutral', color: '#61bec7' },
      { face: 'sad', color: '#ffad62' },
      { face: 'very-sad', color: '#e66442' },
    ],
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="height: 400px; padding: 16px; background: var(--mat-sys-secondary)">
        <app-mood-graph [year]="year" [points]="points" [levels]="levels" />
      </div>
    `,
  }),
};

export default meta;
type Story = StoryObj<MoodGraph>;

export const Default: Story = {};

export const WeeksWithoutEntries: Story = {
  args: { points: points.map((point, week) => (week % 13 < 3 ? { ...point, level: null } : point)) },
};
