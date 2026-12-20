import type { Meta, StoryObj } from '@storybook/angular-vite';
import { FileUploader } from './file-uploader';

const meta: Meta<FileUploader> = {
  title: 'Atoms/FileUploader',
  component: FileUploader,
  tags: ['autodocs'],
  args: {
    accept: ['.daylio', '.json'],
    file: null,
  },
};

export default meta;
type Story = StoryObj<FileUploader>;

export const Empty: Story = {};

export const WithFile: Story = {
  args: { file: new File([new Uint8Array(1_258_291)], 'Filename.extension') },
};

export const SmallFile: Story = {
  args: { file: new File(['{}'], 'backup.json') },
};
