import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Checkbox } from './checkbox';

const meta: Meta<Checkbox> = {
  title: 'Atoms/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  args: {
    label: 'Replace entries',
    checked: false,
    disabled: false,
  },
  render: (args) => ({
    props: args,
    template: '<app-checkbox [label]="label" [(checked)]="checked" [disabled]="disabled" />',
  }),
};

export default meta;
type Story = StoryObj<Checkbox>;

export const Unchecked: Story = {};

export const Checked: Story = {
  args: { checked: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};
