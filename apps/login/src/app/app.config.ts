import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideEffects } from '@ngrx/effects';
import { provideStore, Store } from '@ngrx/store';
import { provideRouter } from '@angular/router';
import { firstValueFrom, filter, take } from 'rxjs';
import { appRoutes } from './app.routes';
import {
  authInterceptor,
  selectUserState,
  UserActions,
  userReducer,
  UserEffects,
} from 'data-access-user';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(appRoutes),
    provideStore({ user: userReducer }),
    provideEffects([UserEffects]),
    provideAppInitializer(() => {
      const store = inject(Store);
      store.dispatch(UserActions.restoreSession());
      return firstValueFrom(
        store.select(selectUserState).pipe(
          filter((state) => !state.loading),
          take(1),
        ),
      );
    }),
  ],
};
