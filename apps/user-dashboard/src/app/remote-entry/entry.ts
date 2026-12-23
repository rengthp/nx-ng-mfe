import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-user-dashboard-entry',
  standalone: true,
  template: '<router-outlet></router-outlet>',
})
export class RemoteEntry {}
