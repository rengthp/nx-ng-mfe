import { Component } from '@angular/core';
import { DailyBookingsDashboard } from './daily-bookings-dashboard';

@Component({
  imports: [DailyBookingsDashboard],
  selector: 'ng-mf-dashboard-entry',
  template: `<ng-mf-daily-bookings-dashboard></ng-mf-daily-bookings-dashboard>`,
})
export class RemoteEntry {}
