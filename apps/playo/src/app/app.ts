import { Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { getRemoteAppHref } from './remote-app-href';
import { selectCurrentUser, UserActions } from 'data-access-user';

@Component({
  imports: [RouterModule],
  selector: 'ng-mf-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  protected title = 'playo';
  protected readonly bookingHref = getRemoteAppHref('/booking', 4203);
  protected readonly currentUser = this.store.selectSignal(selectCurrentUser);

  protected get activityRoute(): string {
    return this.currentUser()?.role === 'admin'
      ? '/dashboard'
      : '/user-dashboard';
  }

  protected logout(): void {
    this.store.dispatch(UserActions.logout());
    void this.router.navigate(['/']);
  }
}
