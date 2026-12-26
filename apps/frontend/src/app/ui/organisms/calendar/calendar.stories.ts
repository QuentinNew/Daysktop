import type { Meta, StoryObj } from '@storybook/angular-vite';
import { componentWrapperDecorator } from '@storybook/angular-vite';
import { Calendar, CalendarEntry } from './calendar';

const sampleEntries: CalendarEntry[] = [
  { date: new Date(2026, 7, 1), moodFace: 'happy', moodColor: '#59d068' },
  { date: new Date(2026, 7, 2), moodFace: 'very-happy', moodColor: '#2ba597' },
  { date: new Date(2026, 7, 3), moodFace: 'very-happy', moodColor: '#2ba597' },
  { date: new Date(2026, 7, 4), moodFace: 'neutral', moodColor: '#61bec7' },
  { date: new Date(2026, 7, 10), moodFace: 'sad', moodColor: '#ffad62' },
  { date: new Date(2026, 7, 15), moodFace: 'very-sad', moodColor: '#e66442' },
  { date: new Date(2026, 7, 22), moodFace: 'happy', moodColor: '#59d068' },
  { date: new Date(2026, 7, 22), moodFace: 'sad', moodColor: '#ffad62' },
];

const meta: Meta<Calendar> = {
  title: 'Organisms/Calendar',
  component: Calendar,
  tags: ['autodocs'],
  decorators: [componentWrapperDecorator((story) => `<div style="padding-top: 16px">${story}</div>`)],
  args: {
    date: new Date(2026, 7, 1),
    earliest: new Date(2026, 0, 1),
    latest: new Date(2026, 11, 1),
    entries: sampleEntries,
    highlightedDates: null,
    selectedDate: new Date(2026, 7, 10),
    pictureCounts: new Map([
      ['2026-08-04', 1],
      ['2026-08-06', 3],
      ['2026-08-15', 2],
    ]),
    width: 420,
  },
  render: (args) => ({
    props: {
      ...args,
      // The date controls emit timestamps instead of Date objects.
      date: new Date(args.date),
      earliest: new Date(args.earliest),
      latest: new Date(args.latest),
      selectedDate: args.selectedDate && new Date(args.selectedDate),
    },
    template:
      '<app-calendar [date]="date" [earliest]="earliest" [latest]="latest" [entries]="entries" [highlightedDates]="highlightedDates" [selectedDate]="selectedDate" [pictureCounts]="pictureCounts" [width]="width" (dateChange)="date = $event; dateChange($event)" (daySelect)="selectedDate = $event; daySelect($event)" />',
  }),
};

export default meta;
type Story = StoryObj<Calendar>;

export const Default: Story = {};
