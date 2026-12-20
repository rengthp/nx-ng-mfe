import { createActionGroup, emptyProps, props } from '@ngrx/store';
import {
  Booking,
  BookingFilters,
  BookingStatus,
  Court,
  CourtAvailability,
  CreateBookingRequest
} from 'booking-service';

export const BookingActions = createActionGroup({
  source: 'Booking',
  events: {
    'Load Courts': emptyProps(),
    'Load Courts Success': props<{ courts: Court[] }>(),
    'Load Courts Failure': props<{ error: string }>(),

    'Load Bookings': props<{ filters?: BookingFilters }>(),
    'Load Bookings Success': props<{ bookings: Booking[] }>(),
    'Load Bookings Failure': props<{ error: string }>(),

    'Create Booking': props<{ payload: CreateBookingRequest }>(),
    'Create Booking Success': props<{ booking: Booking }>(),
    'Create Booking Failure': props<{ error: string }>(),

    'Update Booking Status': props<{ id: number; status: BookingStatus }>(),
    'Update Booking Status Success': props<{ booking: Booking }>(),
    'Update Booking Status Failure': props<{ error: string }>(),

    'Load Availability': props<{ courtId: number; date: string }>(),
    'Load Availability Success': props<{ availability: CourtAvailability }>(),
    'Load Availability Failure': props<{ error: string }>(),

    'Clear Error': emptyProps()
  }
});