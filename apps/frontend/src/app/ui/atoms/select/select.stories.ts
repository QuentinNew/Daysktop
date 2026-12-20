import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Select } from './select';

const meta: Meta<Select> = {
  title: 'Atoms/Select',
  component: Select,
  tags: ['autodocs'],
  args: {
    label: 'Language',
    options: [
      { value: 'en', label: 'English' },
      { value: 'fr', label: 'Français' },
    ],
    value: 'en',
    disabled: false,
  },
  render: (args) => ({
    props: args,
    template:
      '<app-select [label]="label" [options]="options" [value]="value" [disabled]="disabled" (valueChange)="value = $event; valueChange($event)" />',
  }),
};

export default meta;
type Story = StoryObj<Select>;

export const Default: Story = {};

export const Disabled: Story = {
  args: { disabled: true },
};
