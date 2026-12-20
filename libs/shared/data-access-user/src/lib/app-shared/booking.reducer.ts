import { createReducer, on } from '@ngrx/store';
import {
  Booking,
  Court,
  CourtAvailability
} from 'booking-service';
import { BookingActions } from './booking.actions';

export interface BookingState {
  courts: Court[];
  bookings: Booking[];
  availability: CourtAvailability | null;
  loading: boolean;
  error: string | null;
}

export const initialState: BookingState = {
  courts: [],
  bookings: [],
  availability: null,
  loading: false,
  error: null
};

export const bookingReducer = createReducer(
  initialState,

  /* ---------- Courts ---------- */

  on(BookingActions.loadCourts, (state) => ({
    ...state,
    loading: true,
    error: null
  })),

  on(BookingActions.loadCourtsSuccess, (state, { courts }) => ({
    ...state,
    courts,
    loading: false
  })),

  on(BookingActions.loadCourtsFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  /* ---------- Bookings ---------- */

  on(BookingActions.loadBookings, (state) => ({
    ...state,
    loading: true,
    error: null
  })),

  on(BookingActions.loadBookingsSuccess, (state, { bookings }) => ({
    ...state,
    bookings,
    loading: false
  })),

  on(BookingActions.loadBookingsFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  on(BookingActions.createBooking, (state) => ({
    ...state,
    loading: true,
    error: null
  })),

  on(BookingActions.createBookingSuccess, (state, { booking }) => ({
    ...state,
    bookings: [...state.bookings, booking],
    loading: false
  })),

  on(BookingActions.createBookingFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  on(BookingActions.updateBookingStatus, (state) => ({
    ...state,
    loading: true,
    error: null
  })),

  on(BookingActions.updateBookingStatusSuccess, (state, { booking }) => ({
    ...state,
    bookings: state.bookings.map((item) =>
      item.id === booking.id ? booking : item
    ),
    loading: false
  })),

  on(BookingActions.updateBookingStatusFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  /* ---------- Availability ---------- */

  on(BookingActions.loadAvailability, (state) => ({
    ...state,
    availability: null,
    loading: true,
    error: null
  })),

  on(BookingActions.loadAvailabilitySuccess, (state, { availability }) => ({
    ...state,
    availability,
    loading: false
  })),

  on(BookingActions.loadAvailabilityFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  /* ---------- Shared ---------- */

  on(BookingActions.clearError, (state) => ({
    ...state,
    error: null
  }))
);