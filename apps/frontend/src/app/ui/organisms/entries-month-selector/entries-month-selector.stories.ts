import type { Meta, StoryObj } from '@storybook/angular-vite';
import { EntriesMonthSelector } from './entries-month-selector';

const meta: Meta<EntriesMonthSelector> = {
  title: 'Organisms/EntriesMonthSelector',
  component: EntriesMonthSelector,
  tags: ['autodocs'],
  args: {
    groups: [
      {
        year: 2026,
        months: [
          { month: 4, firstIndex: 0 },
          { month: 2, firstIndex: 14 },
          { month: 0, firstIndex: 30 },
        ],
      },
      { year: 2025, months: [{ month: 11, firstIndex: 41 }, { month: 6, firstIndex: 55 }] },
      { year: 2024, months: [{ month: 8, firstIndex: 70 }] },
    ],
    activeIndex: 0,
  },
  render: (args) => ({
    props: args,
    template:
      '<app-entries-month-selector [groups]="groups" [activeIndex]="activeIndex" (monthSelect)="activeIndex = $event; monthSelect($event)" />',
  }),
};

export default meta;
type Story = StoryObj<EntriesMonthSelector>;

export const Default: Story = {};

export const OtherYearActive: Story = {
  args: { activeIndex: 60 },
};
