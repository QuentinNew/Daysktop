import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Button } from './button';
import { Icon } from '../icon/icon';

const meta: Meta<Button> = {
  title: 'Atoms/Button',
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: ['filled', 'outlined', 'text'] },
    disabled: { control: 'boolean' },
  },
  args: {
    variant: 'filled',
    color: 'primary',
    type: 'button',
    disabled: false,
    iconOnly: false,
  },
  render: (args) => ({
    props: args,
    template: `<app-button [variant]="variant" [color]="color" [type]="type" [disabled]="disabled" [iconOnly]="iconOnly">Click me</app-button>`,
  }),
};

export default meta;
type Story = StoryObj<Button>;

export const Filled: Story = {
  args: { variant: 'filled' },
};


export const WithOnlyIcon: Story = {
  args: { variant: 'filled' },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [Icon] },
    template: `<app-button [variant]="variant" [color]="color" [type]="type" [disabled]="disabled" [iconOnly]="true"><app-icon name="arrow-right" /></app-button>`,
  }),
};

export const WithTrailingIcon: Story = {
  args: { variant: 'filled' },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [Icon] },
    template: `<app-button [variant]="variant" [color]="color" [type]="type" [disabled]="disabled" [iconOnly]="iconOnly">Next <app-icon name="arrow-right" /></app-button>`,
  }),
};

export const Outlined: Story = {
  args: { variant: 'outlined' },
};

export const Text: Story = {
  args: { variant: 'text' },
};

export const Disabled: Story = {
  args: { variant: 'filled', disabled: true },
};

export const Error: Story = {
  args: { variant: 'filled', color: 'error' },
};



