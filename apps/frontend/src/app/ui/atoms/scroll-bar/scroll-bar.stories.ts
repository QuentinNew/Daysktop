import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ScrollBar } from './scroll-bar';

const meta: Meta<ScrollBar> = {
  title: 'Atoms/ScrollBar',
  component: ScrollBar,
  tags: ['autodocs'],
  argTypes: {
    progress: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
  },
  args: {
    progress: 0,
    height: 300,
    orientation: 'vertical',
  },
  render: (args) => ({
    props: args,
    template:
      '<app-scroll-bar [height]="height" [orientation]="orientation" [progress]="progress" (progressChange)="progress = $event; progressChange($event)" />',
  }),
};

export default meta;
type Story = StoryObj<ScrollBar>;

export const Top: Story = {};

export const Middle: Story = {
  args: { progress: 0.5 },
};

export const Bottom: Story = {
  args: { progress: 1 },
};

export const Horizontal: Story = {
  args: { orientation: 'horizontal', progress: 0.3 },
  render: (args) => ({
    props: args,
    template: `<div style="width: 300px"><app-scroll-bar style="display: block" [orientation]="orientation" [progress]="progress" (progressChange)="progress = $event; progressChange($event)" /></div>`,
  }),
};
