import type { Meta, StoryObj } from '@storybook/angular-vite';
import { YearMood, YearMoods } from './year-moods';

const PALETTE = [
  { name: 'Radiant', color: '#2ba597' },
  { name: 'Good', color: '#59d068' },
  { name: 'Okay', color: '#61bec7' },
];

const moods: YearMood[] = Array.from({ length: 365 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
  ...PALETTE[(i * i) % PALETTE.length],
}));

const meta: Meta<YearMoods> = {
  title: 'Organisms/YearMoods',
  component: YearMoods,
  tags: ['autodocs'],
  args: { year: 2026, moods },
};

export default meta;
type Story = StoryObj<YearMoods>;

export const Default: Story = {};

export const SeveralMoodsInADay: Story = {
  args: { moods: [...moods, { day: '2026-01-01', name: 'Down', color: '#ffad62' }] },
};

export const Highlighted: Story = {
  args: { highlightedDays: new Set(moods.filter((_, i) => i % 7 === 0).map(({ day }) => day)) },
};
