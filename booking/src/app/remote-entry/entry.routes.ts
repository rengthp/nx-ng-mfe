import { Route } from '@angular/router';
import { Confirmation } from './confirmation';
import { RemoteEntry } from './entry';

export const remoteRoutes: Route[] = [
  { path: '', component: RemoteEntry },
  { path: 'confirmation', component: Confirmation },
];
