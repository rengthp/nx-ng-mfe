import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  Booking,
  BookingService,
  Court,
  UpdateBookingRequest,
} from 'booking-service';
import { BookingDetails } from 'booking-ui';
import { catchError, finalize, forkJoin, Observable, of } from 'rxjs';

@Component({
  selector: 'app-dash-component',
  standalone: true,
  imports: [DatePipe, RouterLink, BookingDetails],
  providers: [BookingService],
  templateUrl: './dash-component.html',
  styleUrl: './dash-component.scss',
})
export class DashComponent implements OnInit {
  private readonly bookingService = inject(BookingService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly minimumDate = this.today();
  bookings: Booking[] = [];
  courts: Court[] = [];
  selectedBooking: Booking | null = null;
  isLoading = false;
  isMutating = false;
  errorMessage = '';
  actionError = '';

  ngOnInit(): void {
    this.loadBookings();
  }

  get upcomingBookings(): Booking[] {
    return this.bookings
      .filter(
        (booking) =>
          booking.status === 'confirmed' && booking.date >= this.minimumDate,
      )
      .sort(
        (left, right) =>
          left.date.localeCompare(right.date) ||
          left.startTime.localeCompare(right.startTime),
      );
  }

  get nextBooking(): Booking | undefined {
    return this.upcomingBookings[0];
  }

  courtFor(booking: Booking): Court | undefined {
    return this.courts.find((court) => court.id === booking.courtId);
  }

  formatTime(value: string): string {
    const [hourText, minute] = value.split(':');
    const hour = Number(hourText);
    return `${hour % 12 || 12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
  }

  openBooking(booking: Booking): void {
    this.selectedBooking = booking;
    this.actionError = '';
  }

  closeBookingDetails(): void {
    if (!this.isMutating) {
      this.selectedBooking = null;
      this.actionError = '';
    }
  }

  saveBooking(payload: UpdateBookingRequest): void {
    if (!this.selectedBooking || this.isMutating) {
      return;
    }
    this.mutateBooking(
      this.bookingService.updateBooking(this.selectedBooking.id, payload),
    );
  }

  cancelBooking(): void {
    if (!this.selectedBooking || this.isMutating) {
      return;
    }
    this.mutateBooking(
      this.bookingService.updateBookingStatus(
        this.selectedBooking.id,
        'cancelled',
      ),
    );
  }

  loadBookings(): void {
    this.isLoading = true;
    this.errorMessage = '';
    forkJoin({
      bookings: this.bookingService.getBookings({ status: 'confirmed' }),
      courts: this.bookingService.getCourts(),
    })
      .pipe(
        catchError((error: unknown) => {
          this.errorMessage = this.getErrorMessage(error);
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result) {
          this.bookings = result.bookings;
          this.courts = result.courts;
        }
        this.isLoading = false;
        this.changeDetector.detectChanges();
      });
  }

  private mutateBooking(request: Observable<Booking>): void {
    this.isMutating = true;
    this.actionError = '';
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isMutating = false;
          this.changeDetector.detectChanges();
        }),
      )
      .subscribe({
        next: (booking) => {
          this.bookings = this.bookings.map((item) =>
            item.id === booking.id ? booking : item,
          );
          this.selectedBooking = booking;
          this.changeDetector.detectChanges();
        },
        error: (error: unknown) => {
          this.actionError = this.getErrorMessage(error);
          this.changeDetector.detectChanges();
        },
      });
  }

  private today(): string {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      '0',
    )}-${String(date.getDate()).padStart(2, '0')}`;
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return (
        error.error?.error ??
        error.error?.message ??
        'The booking service could not be reached. Check that the mock server is running.'
      );
    }
    return error instanceof Error
      ? error.message
      : 'Unable to complete the request. Please try again.';
  }
}
