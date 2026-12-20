import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ActivityPicker, ActivityPickerGroup } from './activity-picker';

const groups: ActivityPickerGroup[] = [
  {
    name: 'Emotion',
    activities: [
      { id: 1, name: 'Color', icon: 'run' },
      { id: 2, name: 'Color', icon: 'run' },
      { id: 3, name: 'Color', icon: 'run' },
    ],
  },
  {
    name: 'Social',
    activities: [
      { id: 4, name: 'Color', icon: 'run' },
      { id: 5, name: 'Color', icon: 'run' },
    ],
  },
];

const meta: Meta<ActivityPicker> = {
  title: 'Organisms/ActivityPicker',
  component: ActivityPicker,
  tags: ['autodocs'],
  args: {
    groups,
    selected: [],
    multiple: false,
    maxHeight: 'calc(100vh - 240px)',
  },
  render: (args) => ({
    props: {
      ...args,
      nextSelection: (selected: number[], id: number, multiple: boolean) => {
        if (selected.includes(id)) {
          return selected.filter((other) => other !== id);
        }
        return multiple ? [...selected, id] : [id];
      },
    },
    template:
      '<app-activity-picker [groups]="groups" [selected]="selected" [multiple]="multiple" [maxHeight]="maxHeight" (toggle)="selected = nextSelection(selected, $event, multiple); toggle($event)" />',
  }),
};

export default meta;
type Story = StoryObj<ActivityPicker>;

export const SingleSelect: Story = {
  args: { multiple: false, selected: [2] },
};

export const MultiSelect: Story = {
  args: { multiple: true, selected: [1, 4] },
};
