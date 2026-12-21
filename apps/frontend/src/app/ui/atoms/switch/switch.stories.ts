import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Switch } from './switch';

const meta: Meta<Switch> = {
  title: 'Atoms/Switch',
  component: Switch,
  tags: ['autodocs'],
  args: {
    label: 'Replace entries',
    checked: false,
    disabled: false,
  },
  render: (args) => ({
    props: args,
    template: '<app-switch [label]="label" [(checked)]="checked" [disabled]="disabled" />',
  }),
};

export default meta;
type Story = StoryObj<Switch>;

export const Off: Story = {};

export const On: Story = {
  args: { checked: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};
