import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Booking,
  BookingStatus,
  Court,
  UpdateBookingRequest,
} from 'booking-service';

interface BookingEditDraft {
  courtId: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'lib-booking-details',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './booking-ui.html',
  styleUrl: './booking-ui.scss',
})
export class BookingDetails implements OnChanges {
  @Input({ required: true }) booking!: Booking;
  @Input() courts: Court[] = [];
  @Input() canChangeCourt = true;
  @Input() canChangeEmail = true;
  @Input() canComplete = true;
  @Input() isMutating = false;
  @Input() errorMessage = '';
  @Input() minimumDate = this.today();

  @Output() readonly dismiss = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<UpdateBookingRequest>();
  @Output() readonly statusChange = new EventEmitter<
    Extract<BookingStatus, 'cancelled' | 'completed'>
  >();

  editDraft: BookingEditDraft | null = null;
  isEditing = false;
  confirmingCancellation = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['booking']) {
      this.isEditing = false;
      this.confirmingCancellation = false;
      this.editDraft = null;
    }
  }

  startEditing(): void {
    if (this.booking.status !== 'confirmed') {
      return;
    }
    this.editDraft = {
      courtId: this.booking.courtId,
      customerName: this.booking.customerName,
      customerPhone: this.booking.customerPhone ?? '',
      customerEmail: this.booking.customerEmail ?? '',
      date: this.booking.date,
      startTime: this.booking.startTime,
      endTime: this.booking.endTime,
    };
    this.isEditing = true;
  }

  saveBooking(): void {
    if (
      !this.editDraft ||
      this.isMutating ||
      this.editDraft.startTime >= this.editDraft.endTime
    ) {
      return;
    }
    this.save.emit({
      courtId: this.canChangeCourt ? this.editDraft.courtId : undefined,
      customerName: this.editDraft.customerName,
      customerPhone: this.editDraft.customerPhone || null,
      customerEmail: this.canChangeEmail
        ? this.editDraft.customerEmail || null
        : undefined,
      date: this.editDraft.date,
      startTime: this.editDraft.startTime,
      endTime: this.editDraft.endTime,
    });
  }

  formatTime(value: string): string {
    const [hourText, minute] = value.split(':');
    const hour = Number(hourText);
    return `${hour % 12 || 12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
  }

  formatDate(value: string): string {
    return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  courtName(courtId: number): string {
    return (
      this.courts.find((court) => court.id === courtId)?.name ??
      `Court ${courtId}`
    );
  }

  private today(): string {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      '0',
    )}-${String(date.getDate()).padStart(2, '0')}`;
  }
}
