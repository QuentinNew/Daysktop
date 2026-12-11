import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, within } from 'storybook/test';
import { FileUploader } from './file-uploader';

const meta: Meta<FileUploader> = {
  title: 'Molecules/FileUploader',
  component: FileUploader,
  tags: ['autodocs'],
  args: {
    acceptedExtensions: ['.png', '.jpeg', '.icon', '.mp3'],
    file: null,
  },
};

export default meta;
type Story = StoryObj<FileUploader>;

export const Default: Story = {};

export const WithFile: Story = {
  args: {
    file: new File(['x'.repeat(1258291)], 'holiday-photo.png', { type: 'image/png' }),
  },
};

export const InvalidDrop: Story = {
  args: {
    fileChange: fn(),
    error: fn(),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const zone = canvas.getByRole('button', { name: /upload a file/i });
    const rejected = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(rejected);
    zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
    await expect(args.error).toHaveBeenCalledOnce();
    await expect(args.error).toHaveBeenCalledWith(expect.stringContaining('notes.txt'));
    await expect(args.fileChange).not.toHaveBeenCalled();
  },
};
