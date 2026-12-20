import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'calendar' },
  {
    path: 'entries',
    title: 'Entries',
    loadComponent: () => import('./entries/entries-list/entries-list').then((m) => m.EntriesList),
  },
  {
    path: 'search',
    title: 'Search results',
    loadComponent: () => import('./entries/entries-list/entries-list').then((m) => m.EntriesList),
  },
  {
    path: 'calendar',
    title: 'Calendar',
    loadComponent: () => import('./calendar/calendar-page/calendar-page').then((m) => m.CalendarPage),
  },
  {
    path: 'settings',
    title: 'Settings',
    loadComponent: () => import('./settings/settings-page/settings-page').then((m) => m.SettingsPage),
  },
  {
    path: 'activities',
    title: 'Activities',
    loadComponent: () =>
      import('./activities/activities-page/activities-page').then((m) => m.ActivitiesPage),
  },
  { path: '**', redirectTo: 'calendar' },
];
