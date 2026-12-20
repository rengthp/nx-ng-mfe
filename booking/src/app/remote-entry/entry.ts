import { CommonModule } from '@angular/common';
import {
  Component,
  ChangeDetectorRef,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { BookingService, Court, CourtAvailability } from '../services/booking.service';
import { getPlayoHomeHref } from './booking-links';

interface TimeSlot {
  startTime: string;
  endTime: string;
  label: string;
}

interface CalendarDay {
  date: string;
  number: number;
  isPast: boolean;
}

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-booking-entry',
  templateUrl: './entry.html',
  styleUrl: './entry.scss',
})
export class RemoteEntry implements OnInit {
  private readonly bookingService = inject(BookingService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  protected readonly timeSlots = this.createTimeSlots();
  protected readonly homeHref = getPlayoHomeHref();
  protected courts: Court[] = [];
  protected selectedCourtId: number | null = null;
  protected selectedStartTime = '10:00';
  protected visibleMonth = this.startOfMonth(new Date());
  protected availabilityByDate: Record<string, CourtAvailability> = {};
  protected isLoadingCourts = true;
  protected isLoadingAvailability = false;
  protected errorMessage = '';
  protected availabilityError = '';

  ngOnInit(): void {
    this.loadCourts();
  }

  protected retryCourts(): void {
    this.errorMessage = '';
    this.isLoadingCourts = true;
    this.loadCourts();
  }

  private loadCourts(): void {
    this.bookingService
      .getCourts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (courts) => {
          this.courts = courts.filter(
            (court) => court.active && court.sport.toLowerCase() === 'badminton'
          );
          this.selectedCourtId = this.courts[0]?.id ?? null;
          this.isLoadingCourts = false;

          if (this.selectedCourtId === null) {
            this.errorMessage = 'No badminton courts are available right now.';
            this.changeDetector.markForCheck();
            return;
          }

          this.loadMonthAvailability();
          this.changeDetector.markForCheck();
        },
        error: () => {
          this.isLoadingCourts = false;
          this.errorMessage = 'We could not load the courts. Please try again.';
          this.changeDetector.markForCheck();
        },
      });
  }

  protected get selectedCourt(): Court | undefined {
    return this.courts.find((court) => court.id === this.selectedCourtId);
  }

  protected get monthLabel(): string {
    return new Intl.DateTimeFormat('en', {
      month: 'long',
      year: 'numeric',
    }).format(this.visibleMonth);
  }

  protected get selectedTimeSlotLabel(): string {
    return (
      this.timeSlots.find(
        (slot) => slot.startTime === this.selectedStartTime
      )?.label ?? ''
    );
  }

  protected get calendarDays(): Array<CalendarDay | null> {
    const year = this.visibleMonth.getFullYear();
    const month = this.visibleMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = this.startOfDay(new Date());
    const days: Array<CalendarDay | null> = Array.from(
      { length: firstWeekday },
      () => null
    );

    for (let number = 1; number <= daysInMonth; number += 1) {
      const date = new Date(year, month, number);
      days.push({
        date: this.toDateKey(date),
        number,
        isPast: date < today,
      });
    }

    return days;
  }

  protected get canGoToPreviousMonth(): boolean {
    return this.visibleMonth > this.startOfMonth(new Date());
  }

  protected get canGoToNextMonth(): boolean {
    const latestMonth = this.startOfMonth(new Date());
    latestMonth.setMonth(latestMonth.getMonth() + 3);
    return this.visibleMonth < latestMonth;
  }

  protected onCourtChange(): void {
    this.availabilityByDate = {};
    this.loadMonthAvailability();
  }

  protected selectTimeSlot(slot: TimeSlot): void {
    this.selectedStartTime = slot.startTime;
  }

  protected goToPreviousMonth(): void {
    if (!this.canGoToPreviousMonth || this.isLoadingAvailability) {
      return;
    }

    this.visibleMonth = new Date(
      this.visibleMonth.getFullYear(),
      this.visibleMonth.getMonth() - 1,
      1
    );
    this.availabilityByDate = {};
    this.loadMonthAvailability();
  }

  protected goToNextMonth(): void {
    if (!this.canGoToNextMonth || this.isLoadingAvailability) {
      return;
    }

    this.visibleMonth = new Date(
      this.visibleMonth.getFullYear(),
      this.visibleMonth.getMonth() + 1,
      1
    );
    this.availabilityByDate = {};
    this.loadMonthAvailability();
  }

  protected isDateAvailable(date: string): boolean {
    const availability = this.availabilityByDate[date];
    const selectedSlot = this.timeSlots.find(
      (slot) => slot.startTime === this.selectedStartTime
    );

    return Boolean(
      !this.isSelectedTimeInPast(date) &&
      availability &&
        selectedSlot &&
        availability.slots.some(
          (slot) =>
            slot.startTime === selectedSlot.startTime &&
            slot.endTime === selectedSlot.endTime &&
            slot.available
        )
    );
  }

  protected dateStatus(date: string, isPast: boolean): string {
    if (isPast) {
      return 'Past';
    }
    if (this.isSelectedTimeInPast(date)) {
      return 'Past time';
    }
    if (this.isDateAvailable(date)) {
      return 'Available';
    }
    if (this.availabilityByDate[date]) {
      return 'Booked';
    }
    return this.isLoadingAvailability ? 'Checking' : 'Unavailable';
  }

  protected isSelectedTimeInPast(date: string): boolean {
    if (date !== this.toDateKey(new Date())) {
      return false;
    }

    const [hour, minute] = this.selectedStartTime.split(':').map(Number);
    const selectedTime = new Date();
    selectedTime.setHours(hour, minute, 0, 0);
    return selectedTime <= new Date();
  }

  protected selectDate(date: string, isPast: boolean): void {
    const court = this.selectedCourt;
    const slot = this.timeSlots.find(
      (timeSlot) => timeSlot.startTime === this.selectedStartTime
    );

    if (!court || !slot || isPast || !this.isDateAvailable(date)) {
      return;
    }

    this.router.navigate(['confirmation'], {
      relativeTo: this.route.parent ?? this.route,
      queryParams: {
        courtId: court.id,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
      },
    });
  }

  protected retryAvailability(): void {
    this.availabilityByDate = {};
    this.loadMonthAvailability();
  }

  private loadMonthAvailability(): void {
    const courtId = this.selectedCourtId;
    if (courtId === null) {
      return;
    }

    const dates = this.calendarDays
      .filter((day): day is CalendarDay => day !== null && !day.isPast)
      .map((day) => day.date);

    if (dates.length === 0) {
      return;
    }

    this.isLoadingAvailability = true;
    this.availabilityError = '';
    forkJoin(
      dates.map((date) => this.bookingService.getAvailability(courtId, date))
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (availability) => {
          this.availabilityByDate = Object.fromEntries(
            availability.map((day) => [day.date, day])
          );
          this.isLoadingAvailability = false;
          this.changeDetector.markForCheck();
        },
        error: () => {
          this.isLoadingAvailability = false;
          this.availabilityError =
            'Availability could not be loaded. Check your connection and try again.';
          this.changeDetector.markForCheck();
        },
      });
  }

  private createTimeSlots(): TimeSlot[] {
    return Array.from({ length: 14 }, (_, index) => {
      const hour = index + 8;
      const nextHour = hour + 1;
      return {
        startTime: `${String(hour).padStart(2, '0')}:00`,
        endTime: `${String(nextHour).padStart(2, '0')}:00`,
        label: `${this.formatHour(hour)} – ${this.formatHour(nextHour)}`,
      };
    });
  }

  private formatHour(hour: number): string {
    const period = hour >= 12 ? 'PM' : 'AM';
    const twelveHour = hour % 12 || 12;
    return `${twelveHour}:00 ${period}`;
  }

  private startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  private startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private toDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
