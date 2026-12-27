import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'calendar' },
  {
    path: 'entries',
    title: 'pages.entries',
    loadComponent: () => import('./entries/entries-list/entries-list').then((m) => m.EntriesList),
  },
  {
    path: 'search',
    title: 'pages.search',
    loadComponent: () => import('./entries/entries-list/entries-list').then((m) => m.EntriesList),
  },
  {
    path: 'calendar',
    title: 'pages.calendar',
    loadComponent: () => import('./calendar/calendar-page/calendar-page').then((m) => m.CalendarPage),
  },
  {
    path: 'settings',
    title: 'pages.settings',
    loadComponent: () => import('./settings/settings-page/settings-page').then((m) => m.SettingsPage),
  },
  {
    path: 'activities',
    title: 'pages.activities',
    loadComponent: () =>
      import('./activities/activities-page/activities-page').then((m) => m.ActivitiesPage),
  },
  {
    path: 'statistics',
    title: 'pages.statistics',
    loadComponent: () => import('./statistics/statistics-page/statistics-page').then((m) => m.StatisticsPage),
  },
  {
    path: 'statistics/wrapped/:year',
    title: 'pages.wrapped',
    loadComponent: () => import('./statistics/wrapped-page/wrapped-page').then((m) => m.WrappedPage),
  },
  { path: '**', redirectTo: 'calendar' },
];
