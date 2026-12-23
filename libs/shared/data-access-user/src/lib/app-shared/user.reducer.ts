import { createReducer, on } from '@ngrx/store';
import { AuthUser } from './auth-token';
import { UserActions } from './user.actions';

export interface UserState {
  token: string | null;
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

export const initialUserState: UserState = {
  token: null,
  user: null,
  loading: false,
  error: null,
};

export const userReducer = createReducer(
  initialUserState,
  on(UserActions.login, (state) => ({
    ...state,
    token: null,
    user: null,
    loading: true,
    error: null,
  })),
  on(UserActions.loginSuccess, (state, { token, user }) => ({
    ...state,
    token,
    user,
    loading: false,
    error: null,
  })),
  on(UserActions.loginFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),
  on(UserActions.restoreSession, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(UserActions.restoreSessionSuccess, (state, { token, user }) => ({
    ...state,
    token,
    user,
    loading: false,
  })),
  on(UserActions.logout, () => initialUserState),
);
