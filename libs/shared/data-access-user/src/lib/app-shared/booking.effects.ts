import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { BookingService } from 'booking-service';
import { BookingActions } from './booking.actions';

@Injectable()
export class BookingEffects {
  private readonly actions$ = inject(Actions);
  private readonly bookingService = inject(BookingService);

  loadCourts$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BookingActions.loadCourts),
      switchMap(() =>
        this.bookingService.getCourts().pipe(
          map((courts) => BookingActions.loadCourtsSuccess({ courts })),
          catchError((error) =>
            of(
              BookingActions.loadCourtsFailure({
                error: this.getErrorMessage(error)
              })
            )
          )
        )
      )
    )
  );

  loadBookings$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BookingActions.loadBookings),
      switchMap(({ filters }) =>
        this.bookingService.getBookings(filters).pipe(
          map((bookings) => BookingActions.loadBookingsSuccess({ bookings })),
          catchError((error) =>
            of(
              BookingActions.loadBookingsFailure({
                error: this.getErrorMessage(error)
              })
            )
          )
        )
      )
    )
  );

  createBooking$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BookingActions.createBooking),
      switchMap(({ payload }) =>
        this.bookingService.createBooking(payload).pipe(
          map((booking) => BookingActions.createBookingSuccess({ booking })),
          catchError((error) =>
            of(
              BookingActions.createBookingFailure({
                error: this.getErrorMessage(error)
              })
            )
          )
        )
      )
    )
  );

  updateBookingStatus$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BookingActions.updateBookingStatus),
      switchMap(({ id, status }) =>
        this.bookingService.updateBookingStatus(id, status).pipe(
          map((booking) =>
            BookingActions.updateBookingStatusSuccess({ booking })
          ),
          catchError((error) =>
            of(
              BookingActions.updateBookingStatusFailure({
                error: this.getErrorMessage(error)
              })
            )
          )
        )
      )
    )
  );

  loadAvailability$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BookingActions.loadAvailability),
      switchMap(({ courtId, date }) =>
        this.bookingService.getAvailability(courtId, date).pipe(
          map((availability) =>
            BookingActions.loadAvailabilitySuccess({ availability })
          ),
          catchError((error) =>
            of(
              BookingActions.loadAvailabilityFailure({
                error: this.getErrorMessage(error)
              })
            )
          )
        )
      )
    )
  );

  private getErrorMessage(error: unknown): string {
    const httpError = error as {
      error?: { error?: string; message?: string };
      message?: string;
    };
    return (
      httpError.error?.error ||
      httpError.error?.message ||
      httpError.message ||
      'An unexpected error occurred'
    );
  }
}