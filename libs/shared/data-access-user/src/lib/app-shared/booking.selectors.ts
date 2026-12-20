import { createFeatureSelector, createSelector } from '@ngrx/store';
import { BookingState } from './booking.reducer';

export const selectBookingState =
  createFeatureSelector<BookingState>('bookings');

export const selectAllCourts = createSelector(
  selectBookingState,
  (state) => state.courts
);

export const selectAllBookings = createSelector(
  selectBookingState,
  (state) => state.bookings
);

export const selectAvailability = createSelector(
  selectBookingState,
  (state) => state.availability
);

export const selectBookingLoading = createSelector(
  selectBookingState,
  (state) => state.loading
);

export const selectBookingError = createSelector(
  selectBookingState,
  (state) => state.error
);

export const selectConfirmedBookings = createSelector(
  selectAllBookings,
  (bookings) => bookings.filter((booking) => booking.status === 'confirmed')
);

export const selectBookingsByCourt = (courtId: number) =>
  createSelector(selectAllBookings, (bookings) =>
    bookings.filter((booking) => booking.courtId === courtId)
  );

export const selectCourtById = (courtId: number) =>
  createSelector(selectAllCourts, (courts) =>
    courts.find((court) => court.id === courtId)
  );