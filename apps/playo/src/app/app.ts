import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { getRemoteAppHref } from './remote-app-href';

@Component({
  imports: [RouterModule],
  selector: 'ng-mf-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected title = 'playo';
  protected readonly loginHref = getRemoteAppHref('/login', 4201);
  protected readonly bookingHref = getRemoteAppHref('/booking', 4203);
}
