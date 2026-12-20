import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-booking-root',
  template: '<router-outlet></router-outlet>',
})
export class BookingApp {}
