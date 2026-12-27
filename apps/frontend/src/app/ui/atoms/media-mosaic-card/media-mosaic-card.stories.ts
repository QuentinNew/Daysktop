import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MediaMosaicCard } from './media-mosaic-card';

const pictures = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    picture: `https://picsum.photos/seed/Daylio${i}/320/320`,
    zoom: 1,
    focalX: 50,
    focalY: 50,
  }));

const meta: Meta<MediaMosaicCard> = {
  title: 'Atoms/MediaMosaicCard',
  component: MediaMosaicCard,
  tags: ['autodocs'],
  args: {
    name: 'Group name',
    pictures: pictures(4),
    size: 160,
  },
};

export default meta;
type Story = StoryObj<MediaMosaicCard>;

export const Default: Story = {};

export const ThreePictures: Story = {
  args: {
    pictures: pictures(3),
  },
};

export const TwoPictures: Story = {
  args: {
    pictures: pictures(2),
  },
};

export const OnePicture: Story = {
  args: {
    pictures: pictures(1),
  },
};

export const Empty: Story = {
  args: {
    pictures: [],
  },
};
