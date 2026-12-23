import { createActionGroup, emptyProps, props } from '@ngrx/store';
import type { AuthUser } from './auth-token';

export const UserActions = createActionGroup({
  source: 'User',
  events: {
    Login: props<{
      email: string;
      password: string;
      rememberMe: boolean;
    }>(),
    'Login Success': props<{
      token: string;
      user: AuthUser;
      rememberMe: boolean;
    }>(),
    'Login Failure': props<{ error: string }>(),
    'Restore Session': emptyProps(),
    'Restore Session Success': props<{
      token: string | null;
      user: AuthUser | null;
    }>(),
    Logout: emptyProps(),
  },
});
