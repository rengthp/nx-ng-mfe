import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import {
  clearStoredToken,
  decodeAuthToken,
  readStoredToken,
  storeToken,
} from './auth-token';
import { AuthService } from './auth.service';
import { UserActions } from './user.actions';

@Injectable()
export class UserEffects {
  private readonly actions$ = inject(Actions);
  private readonly authService = inject(AuthService);

  login$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserActions.login),
      switchMap(({ email, password, rememberMe }) =>
        this.authService.login(email, password).pipe(
          map(({ token }) => {
            const user = decodeAuthToken(token);
            return user
              ? UserActions.loginSuccess({ token, user, rememberMe })
              : UserActions.loginFailure({
                  error:
                    'The authentication service returned an invalid token.',
                });
          }),
          catchError((error: unknown) =>
            of(
              UserActions.loginFailure({ error: this.getErrorMessage(error) }),
            ),
          ),
        ),
      ),
    ),
  );

  persistToken$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(UserActions.loginSuccess),
        tap(({ token, rememberMe }) => storeToken(token, rememberMe)),
      ),
    { dispatch: false },
  );

  restoreSession$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserActions.restoreSession),
      map(() => {
        const token = readStoredToken();
        const user = token ? decodeAuthToken(token) : null;
        if (token && !user) {
          clearStoredToken();
        }
        return UserActions.restoreSessionSuccess({
          token: user ? token : null,
          user,
        });
      }),
    ),
  );

  clearToken$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(UserActions.logout),
        tap(() => clearStoredToken()),
      ),
    { dispatch: false },
  );

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return (
        error.error?.error ??
        error.error?.message ??
        'The authentication service could not be reached. Check that the mock server is running.'
      );
    }
    return error instanceof Error
      ? error.message
      : 'Unable to sign in. Please try again.';
  }
}
