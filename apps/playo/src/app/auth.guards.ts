import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectCurrentUser } from 'data-access-user';

export const authenticatedGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const user = inject(Store).selectSignal(selectCurrentUser)();
  return (
    Boolean(user) ||
    router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    })
  );
};

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  const user = inject(Store).selectSignal(selectCurrentUser)();
  return user?.role === 'admin'
    ? true
    : router.createUrlTree(['/user-dashboard']);
};

export const playerGuard: CanActivateFn = () => {
  const router = inject(Router);
  const user = inject(Store).selectSignal(selectCurrentUser)();
  return user?.role === 'user' ? true : router.createUrlTree(['/dashboard']);
};

export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  const user = inject(Store).selectSignal(selectCurrentUser)();
  return user
    ? router.createUrlTree([
        user.role === 'admin' ? '/dashboard' : '/user-dashboard',
      ])
    : true;
};
