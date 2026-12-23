import {
  inject,
  ApplicationConfig,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import {
  authInterceptor,
  BookingEffects,
  bookingReducer,
  selectUserState,
  UserActions,
  userReducer,
  UserEffects,
} from 'data-access-user';
import { firstValueFrom, filter, take } from 'rxjs';
import { Store } from '@ngrx/store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(appRoutes),
    provideStore({ bookings: bookingReducer, user: userReducer }),
    provideEffects([BookingEffects, UserEffects]),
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
