import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { applicationConfig } from '@storybook/angular-vite';
import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog';

const withData = (data: ConfirmDialogData) =>
  applicationConfig({
    providers: [
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: MatDialogRef, useValue: { close: () => undefined } },
    ],
  });

const meta: Meta<ConfirmDialog> = {
  title: 'Organisms/ConfirmDialog',
  component: ConfirmDialog,
  tags: ['autodocs'],
  render: () => ({
    template:
      '<div class="confirm-dialog-panel" style="width: 420px"><div class="mdc-dialog__surface" style="border-radius: 28px"><app-confirm-dialog /></div></div>',
  }),
};

export default meta;
type Story = StoryObj<ConfirmDialog>;

export const Default: Story = {
  decorators: [withData({ title: 'Title', message: 'Message' })],
};

export const Deletion: Story = {
  decorators: [
    withData({
      title: 'Delete media',
      message: 'Delete "Media name"? This cannot be undone.',
      confirmLabel: 'Delete',
      confirmColor: 'error',
    }),
  ],
};
