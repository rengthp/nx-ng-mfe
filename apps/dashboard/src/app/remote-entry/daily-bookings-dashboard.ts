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
import { FormsModule } from '@angular/forms';
import {
  Booking,
  BookingService,
  BookingStatus,
  Court,
  UpdateBookingRequest,
} from 'booking-service';
import {
  catchError,
  finalize,
  forkJoin,
  of,
  Subject,
  switchMap,
  tap,
} from 'rxjs';

type ScheduleView = 'day' | 'week' | 'month';
type StatusFilter = BookingStatus | 'all';

interface BookingEditForm {
  courtId: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'ng-mf-daily-bookings-dashboard',
  standalone: true,
  imports: [DatePipe, FormsModule],
  providers: [BookingService],
  templateUrl: './daily-bookings-dashboard.html',
  styleUrl: './daily-bookings-dashboard.scss',
})
export class DailyBookingsDashboard implements OnInit {
  private readonly bookingService = inject(BookingService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dateSelection = new Subject<string>();

  readonly minimumDate = this.getDateOffset(1);
  selectedDate = this.minimumDate;
  bookings: Booking[] = [];
  courts: Court[] = [];
  selectedCourtId = 0;
  selectedStatus: StatusFilter = 'all';
  customerSearch = '';
  scheduleView: ScheduleView = 'day';
  analyticsStartDate = this.minimumDate;
  analyticsEndDate = this.getDateOffset(6);
  selectedBooking: Booking | null = null;
  editDraft: BookingEditForm | null = null;
  isEditing = false;
  isMutating = false;
  confirmingCancellation = false;
  actionError = '';
  isLoading = false;
  errorMessage = '';

  constructor() {
    this.dateSelection
      .pipe(
        tap(() => {
          this.isLoading = true;
          this.errorMessage = '';
        }),
        switchMap(() =>
          forkJoin({
            courts: this.bookingService.getCourts(),
            bookings: this.bookingService.getBookings(),
          }).pipe(
            catchError((error: unknown) => {
              this.errorMessage = this.getErrorMessage(error);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result) {
          this.courts = result.courts;
          this.bookings = result.bookings.sort(
            (a, b) =>
              a.date.localeCompare(b.date) ||
              a.startTime.localeCompare(b.startTime),
          );
        }
        this.isLoading = false;
        this.changeDetector.detectChanges();
      });
  }

  ngOnInit(): void {
    this.loadBookings();
  }

  get dateLabel(): string {
    return this.formatLongDate(this.selectedDate);
  }

  get scheduleTitle(): string {
    if (this.scheduleView === 'day') {
      return this.dateLabel;
    }
    if (this.scheduleView === 'month') {
      return new Date(`${this.selectedDate}T00:00:00`).toLocaleDateString(
        'en-US',
        { month: 'long', year: 'numeric' },
      );
    }
    const dates = this.weekDates;
    const start = dates[0];
    const end = dates[dates.length - 1];
    return `${this.formatShortDate(start)} – ${this.formatShortDate(end)}`;
  }

  get scheduleHeading(): string {
    return `${this.scheduleView.toUpperCase()} SCHEDULE`;
  }

  get scheduleDates(): string[] {
    if (this.scheduleView === 'day') {
      return [this.selectedDate];
    }
    if (this.scheduleView === 'week') {
      return this.weekDates;
    }
    return this.monthGridDates;
  }

  get visibleBookings(): Booking[] {
    const search = this.customerSearch.trim().toLocaleLowerCase();
    return this.bookings
      .filter(
        (booking) =>
          booking.date >= this.scheduleStartDate &&
          booking.date <= this.scheduleEndDate,
      )
      .filter(
        (booking) =>
          !this.selectedCourtId || booking.courtId === this.selectedCourtId,
      )
      .filter(
        (booking) =>
          this.selectedStatus === 'all' ||
          booking.status === this.selectedStatus,
      )
      .filter(
        (booking) =>
          !search ||
          [
            booking.customerName,
            booking.customerEmail ?? '',
            booking.customerPhone ?? '',
          ].some((value) => value.toLocaleLowerCase().includes(search)),
      );
  }

  get scheduleStartDate(): string {
    if (this.scheduleView === 'day') {
      return this.selectedDate;
    }
    if (this.scheduleView === 'week') {
      return this.weekDates[0];
    }
    return `${this.selectedDate.slice(0, 7)}-01`;
  }

  get scheduleEndDate(): string {
    if (this.scheduleView === 'day') {
      return this.selectedDate;
    }
    if (this.scheduleView === 'week') {
      return this.weekDates[6];
    }
    const monthStart = new Date(`${this.selectedDate.slice(0, 7)}-01T00:00:00`);
    monthStart.setMonth(monthStart.getMonth() + 1, 0);
    return this.formatDate(monthStart);
  }

  get weekDates(): string[] {
    const date = new Date(`${this.selectedDate}T00:00:00`);
    const mondayOffset = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - mondayOffset);
    return Array.from({ length: 7 }, (_, index) =>
      this.formatDate(this.addDays(date, index)),
    );
  }

  get monthGridDates(): string[] {
    const firstOfMonth = new Date(
      `${this.selectedDate.slice(0, 7)}-01T00:00:00`,
    );
    const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
    firstOfMonth.setDate(firstOfMonth.getDate() - mondayOffset);
    const lastOfMonth = new Date(firstOfMonth);
    lastOfMonth.setMonth(lastOfMonth.getMonth() + 1);
    while (lastOfMonth.getDay() !== 1) {
      lastOfMonth.setDate(lastOfMonth.getDate() + 1);
    }
    const numberOfDays = Math.round(
      (lastOfMonth.getTime() - firstOfMonth.getTime()) / 86400000,
    );
    return Array.from({ length: numberOfDays }, (_, index) =>
      this.formatDate(this.addDays(firstOfMonth, index)),
    );
  }

  get dateBookings(): Booking[] {
    return this.bookings.filter(
      (booking) => booking.date === this.selectedDate,
    );
  }

  get confirmedCount(): number {
    return this.dateBookings.filter((booking) => booking.status === 'confirmed')
      .length;
  }

  get bookedCourtCount(): number {
    return new Set(
      this.dateBookings
        .filter((booking) => booking.status === 'confirmed')
        .map((booking) => booking.courtId),
    ).size;
  }

  get bookedHours(): string {
    const minutes = this.dateBookings
      .filter((booking) => booking.status === 'confirmed')
      .reduce(
        (total, booking) =>
          total +
          this.timeToMinutes(booking.endTime) -
          this.timeToMinutes(booking.startTime),
        0,
      );
    return (minutes / 60).toFixed(1);
  }

  get analyticsRangeIsValid(): boolean {
    return (
      Boolean(this.analyticsStartDate) &&
      Boolean(this.analyticsEndDate) &&
      this.analyticsStartDate <= this.analyticsEndDate
    );
  }

  get analyticsRangeDays(): number {
    if (!this.analyticsRangeIsValid) {
      return 0;
    }
    const [startYear, startMonth, startDay] = this.analyticsStartDate
      .split('-')
      .map(Number);
    const [endYear, endMonth, endDay] = this.analyticsEndDate
      .split('-')
      .map(Number);
    const start = Date.UTC(startYear, startMonth - 1, startDay);
    const end = Date.UTC(endYear, endMonth - 1, endDay);
    return Math.round((end - start) / 86400000) + 1;
  }

  get analyticsBookings(): Booking[] {
    if (!this.analyticsRangeIsValid) {
      return [];
    }
    return this.bookings.filter(
      (booking) =>
        booking.date >= this.analyticsStartDate &&
        booking.date <= this.analyticsEndDate &&
        booking.status !== 'cancelled',
    );
  }

  get analyticsRevenue(): number {
    return this.analyticsBookings.reduce((total, booking) => {
      const court = this.courtFor(booking);
      const hours =
        (this.timeToMinutes(booking.endTime) -
          this.timeToMinutes(booking.startTime)) /
        60;
      return total + hours * (court?.hourlyRate ?? 0);
    }, 0);
  }

  get analyticsBookedHours(): number {
    return this.analyticsBookings.reduce(
      (total, booking) =>
        total +
        (this.timeToMinutes(booking.endTime) -
          this.timeToMinutes(booking.startTime)) /
          60,
      0,
    );
  }

  get analyticsUtilization(): number {
    const capacityHours =
      this.courts.filter((court) => court.active).length *
      this.analyticsRangeDays *
      14;
    return capacityHours
      ? Math.min(
          100,
          Math.round((this.analyticsBookedHours / capacityHours) * 100),
        )
      : 0;
  }

  get canMovePrevious(): boolean {
    return this.shiftedDate(-1) >= this.minimumDate;
  }

  onDateChange(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    const nextDate = event.target.value;
    if (nextDate && nextDate >= this.minimumDate) {
      this.selectedDate = nextDate;
      this.loadBookings();
    }
  }

  moveDate(direction: number): void {
    const nextDate = this.shiftedDate(direction);
    if (direction > 0 || nextDate >= this.minimumDate) {
      this.selectedDate = nextDate;
      this.loadBookings();
    }
  }

  setScheduleView(view: ScheduleView): void {
    this.scheduleView = view;
  }

  onCourtFilterChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.selectedCourtId = Number(event.target.value);
    }
  }

  onStatusFilterChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      const { value } = event.target;
      if (
        value === 'all' ||
        value === 'confirmed' ||
        value === 'completed' ||
        value === 'cancelled'
      ) {
        this.selectedStatus = value;
      }
    }
  }

  onAnalyticsRangeChange(): void {
    if (
      this.analyticsStartDate &&
      this.analyticsEndDate &&
      this.analyticsStartDate > this.analyticsEndDate
    ) {
      this.analyticsEndDate = this.analyticsStartDate;
    }
  }

  selectDate(date: string): void {
    if (date >= this.minimumDate) {
      this.selectedDate = date;
    }
  }

  bookingsForDate(date: string): Booking[] {
    return this.visibleBookings.filter((booking) => booking.date === date);
  }

  courtFor(booking: Booking): Court | undefined {
    return this.courts.find((court) => court.id === booking.courtId);
  }

  openBooking(booking: Booking): void {
    this.selectedBooking = booking;
    this.isEditing = false;
    this.confirmingCancellation = false;
    this.actionError = '';
  }

  closeBookingDetails(): void {
    if (!this.isMutating) {
      this.selectedBooking = null;
      this.editDraft = null;
      this.isEditing = false;
      this.confirmingCancellation = false;
      this.actionError = '';
    }
  }

  startEditing(): void {
    if (!this.selectedBooking || this.selectedBooking.status !== 'confirmed') {
      return;
    }
    const booking = this.selectedBooking;
    this.editDraft = {
      courtId: booking.courtId,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone ?? '',
      customerEmail: booking.customerEmail ?? '',
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
    };
    this.isEditing = true;
    this.actionError = '';
  }

  saveBooking(): void {
    if (!this.selectedBooking || !this.editDraft || this.isMutating) {
      return;
    }
    const payload: UpdateBookingRequest = {
      ...this.editDraft,
      customerPhone: this.editDraft.customerPhone || undefined,
      customerEmail: this.editDraft.customerEmail || undefined,
    };
    this.performBookingMutation(
      this.bookingService.updateBooking(this.selectedBooking.id, payload),
    );
  }

  changeBookingStatus(status: 'cancelled' | 'completed'): void {
    if (
      !this.selectedBooking ||
      this.selectedBooking.status !== 'confirmed' ||
      this.isMutating
    ) {
      return;
    }
    this.performBookingMutation(
      this.bookingService.updateBookingStatus(this.selectedBooking.id, status),
    );
  }

  formatTime(value: string): string {
    const [hourText, minute] = value.split(':');
    const hour = Number(hourText);
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minute} ${period}`;
  }

  formatDuration(booking: Booking): string {
    const minutes =
      this.timeToMinutes(booking.endTime) -
      this.timeToMinutes(booking.startTime);
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  formatLongDate(value: string): string {
    return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  formatShortDate(value: string): string {
    return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();
  }

  private loadBookings(): void {
    this.dateSelection.next(this.selectedDate);
  }

  private performBookingMutation(
    request: ReturnType<BookingService['updateBooking']>,
  ): void {
    this.isMutating = true;
    this.actionError = '';
    request
      .pipe(
        finalize(() => {
          this.isMutating = false;
          this.changeDetector.detectChanges();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (booking) => {
          this.bookings = this.bookings
            .map((item) => (item.id === booking.id ? booking : item))
            .sort(
              (a, b) =>
                a.date.localeCompare(b.date) ||
                a.startTime.localeCompare(b.startTime),
            );
          this.selectedBooking = booking;
          this.isEditing = false;
          this.confirmingCancellation = false;
          this.changeDetector.detectChanges();
        },
        error: (error: unknown) => {
          this.actionError = this.getErrorMessage(error);
          this.changeDetector.detectChanges();
        },
      });
  }

  private getDateOffset(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return this.formatDate(date);
  }

  private shiftedDate(direction: number): string {
    const date = new Date(`${this.selectedDate}T00:00:00`);
    if (this.scheduleView === 'day') {
      date.setDate(date.getDate() + direction);
    } else if (this.scheduleView === 'week') {
      date.setDate(date.getDate() + direction * 7);
    } else {
      const dayOfMonth = date.getDate();
      date.setDate(1);
      date.setMonth(date.getMonth() + direction);
      const lastDay = new Date(
        date.getFullYear(),
        date.getMonth() + 1,
        0,
      ).getDate();
      date.setDate(Math.min(dayOfMonth, lastDay));
    }
    return this.formatDate(date);
  }

  private addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private timeToMinutes(value: string): number {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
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
