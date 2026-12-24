import { ActivityWithGroup } from '../../app/activities/activities.service';
import { Mood } from '../../app/entries/entry.model';
import { ActivityIconName } from '../../app/ui/atoms/icon/icon';

function mood(id: number, name: string, moodGroupId: number, color: string): Mood {
  return { id, name, icon: null, color, moodGroupId };
}

export const MOOD = {
  radiant: mood(1, 'Radiant', 1, '#2ba597'),
  proud: mood(2, 'Proud', 1, '#1f8a9c'),
  good: mood(3, 'Good', 2, '#59d068'),
  okay: mood(4, 'Okay', 3, '#61bec7'),
  stressed: mood(5, 'Stressed', 4, '#ffad62'),
  down: mood(6, 'Down', 4, '#e8924a'),
  angry: mood(7, 'Angry', 5, '#e66442'),
};

export const MOODS: Mood[] = Object.values(MOOD);

let nextActivityId = 1;

function group<Key extends string>(
  id: number,
  name: string,
  activities: Record<Key, [name: string, icon: ActivityIconName]>,
): Record<Key, ActivityWithGroup> {
  const entries = Object.entries<[string, ActivityIconName]>(activities);
  return Object.fromEntries(
    entries.map(([key, [activityName, icon]]) => [
      key,
      { id: nextActivityId++, name: activityName, icon, group: { id, name } },
    ]),
  ) as Record<Key, ActivityWithGroup>;
}

export const ACTIVITY = {
  ...group(1, 'Feelings', {
    excited: ['Excited', 'confetti'],
    grateful: ['Grateful', 'heart'],
    anxious: ['Anxious', 'brain'],
    frustrated: ['Frustrated', 'cloud-bolt'],
    exhausted: ['Exhausted', 'zzz'],
  }),
  ...group(2, 'People', {
    friends: ['Friends', 'users'],
    family: ['Family', 'heart-handshake'],
    call: ['Phone call', 'phone'],
    party: ['Party', 'glass-full'],
    gifts: ['Gifts', 'balloon'],
  }),
  ...group(3, 'Home', {
    moving: ['Moving out', 'home'],
    decorating: ['Decorating', 'palette'],
    plants: ['Plants', 'leaf-maple'],
    diy: ['DIY', 'hammer'],
    cooking: ['Cooking', 'grill'],
    cleaning: ['Cleaning', 'wash-dry-1'],
    shopping: ['Shopping', 'shopping-cart'],
  }),
  ...group(4, 'Work', {
    office: ['Office', 'briefcase-2'],
    remote: ['Remote work', 'device-laptop'],
    project: ['Side project', 'device-workstation'],
  }),
  ...group(5, 'Leisure', {
    games: ['Video games', 'device-gamepad-2'],
    series: ['Series', 'device-tv'],
    reading: ['Reading', 'book'],
    theatre: ['Theatre', 'masks-theater'],
    park: ['Theme park', 'building-fortress'],
    running: ['Running', 'run'],
    climbing: ['Climbing', 'mountain'],
    walk: ['Walk', 'tree'],
    rest: ['Rest', 'bed'],
  }),
  ...group(6, 'Weather', {
    sunny: ['Sunny', 'sun'],
    rainy: ['Rainy', 'droplets'],
    stormy: ['Stormy', 'cloud'],
  }),
};

export const ACTIVITIES: ActivityWithGroup[] = Object.values(ACTIVITY);
