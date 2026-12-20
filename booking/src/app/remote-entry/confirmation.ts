import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Booking, BookingService, Court } from '../services/booking.service';
import { getPlayoHomeHref } from './booking-links';

interface BookingSelection {
  courtId: number;
  date: string;
  startTime: string;
  endTime: string;
}

@Component({
  imports: [CommonModule, FormsModule, RouterLink],
  selector: 'app-booking-confirmation',
  templateUrl: './confirmation.html',
  styleUrl: './confirmation.scss',
})
export class Confirmation implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly bookingService = inject(BookingService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  protected readonly homeHref = getPlayoHomeHref();
  protected selection: BookingSelection | null = null;
  protected court: Court | null = null;
  protected customerName = '';
  protected customerPhone = '';
  protected customerEmail = '';
  protected isLoadingCourt = true;
  protected isSubmitting = false;
  protected errorMessage = '';
  protected confirmedBooking: Booking | null = null;

  ngOnInit(): void {
    const query = this.route.snapshot.queryParamMap;
    const courtId = Number(query.get('courtId'));
    const date = query.get('date') ?? '';
    const startTime = query.get('startTime') ?? '';
    const endTime = query.get('endTime') ?? '';

    if (
      !Number.isInteger(courtId) ||
      courtId < 1 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^([01]\d|2[0-3]):00$/.test(startTime) ||
      !/^([01]\d|2[0-3]):00$/.test(endTime) ||
      startTime >= endTime
    ) {
      this.isLoadingCourt = false;
      this.errorMessage = 'This booking selection is invalid. Please choose a time again.';
      return;
    }

    this.selection = { courtId, date, startTime, endTime };
    this.bookingService
      .getCourt(courtId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (court) => {
          this.court = court;
          this.isLoadingCourt = false;
          this.changeDetector.markForCheck();
        },
        error: () => {
          this.isLoadingCourt = false;
          this.errorMessage = 'We could not load this court. Please choose a time again.';
          this.changeDetector.markForCheck();
        },
      });
  }

  protected get formattedDate(): string {
    if (!this.selection) {
      return '';
    }

    const [year, month, day] = this.selection.date.split('-').map(Number);
    return new Intl.DateTimeFormat('en', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(year, month - 1, day));
  }

  protected get formattedTime(): string {
    if (!this.selection) {
      return '';
    }

    return `${this.formatTime(this.selection.startTime)} – ${this.formatTime(
      this.selection.endTime
    )}`;
  }

  protected confirmBooking(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    if (!this.selection) {
      this.errorMessage = 'This booking selection is invalid. Please choose a time again.';
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';
    this.bookingService
      .createBooking({
        courtId: this.selection.courtId,
        customerName: this.customerName.trim(),
        customerPhone: this.customerPhone.trim(),
        customerEmail: this.customerEmail.trim(),
        date: this.selection.date,
        startTime: this.selection.startTime,
        endTime: this.selection.endTime,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (booking) => {
          this.confirmedBooking = booking;
          this.isSubmitting = false;
          this.changeDetector.markForCheck();
        },
        error: (error: { status?: number }) => {
          this.isSubmitting = false;
          this.errorMessage =
            error.status === 409
              ? 'That time was just booked. Go back and choose another available date.'
              : error.status === 0
                ? 'We could not reach the booking service. Please try again.'
                : 'We could not confirm your booking. Please try again.';
          this.changeDetector.markForCheck();
        },
      });
  }

  private formatTime(time: string): string {
    const [hourText] = time.split(':');
    const hour = Number(hourText);
    return `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`;
  }
}
