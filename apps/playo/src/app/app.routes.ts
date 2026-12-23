import { Route } from '@angular/router';
import { NxWelcome } from './nx-welcome';
import {
  adminGuard,
  authenticatedGuard,
  guestGuard,
  playerGuard,
} from './auth.guards';

export const appRoutes: Route[] = [
  {
    path: 'user-dashboard',
    canActivate: [authenticatedGuard, playerGuard],
    loadChildren: () =>
      import('userDashboard/Routes').then((m) => m.remoteRoutes),
  },
  {
    path: 'booking',
    loadChildren: () => import('booking/Routes').then((m) => m.remoteRoutes),
  },
  {
    path: 'dashboard',
    canActivate: [authenticatedGuard, adminGuard],
    loadChildren: () => import('dashboard/Routes').then((m) => m.remoteRoutes),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadChildren: () => import('login/Routes').then((m) => m.remoteRoutes),
  },
  {
    path: '',
    component: NxWelcome,
  },
];
