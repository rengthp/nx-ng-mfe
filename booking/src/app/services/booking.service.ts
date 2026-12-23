import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

/* ---------------- Models ---------------- */

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed';

export interface Court {
  id: number;
  name: string;
  sport: string;
  surface: string;
  hourlyRate: number;
  active: boolean;
}

export interface CreateCourtRequest {
  name: string;
  sport: string;
  surface?: string;
  hourlyRate?: number;
}

export interface UpdateCourtRequest extends Partial<CreateCourtRequest> {
  active?: boolean;
}

export interface Booking {
  id: number;
  courtId: number;
  customerName: string;
  customerPhone?: string | null;
  customerEmail: string | null;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  status: BookingStatus;
  createdAt: string;
}

export interface CreateBookingRequest {
  courtId: number;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  date: string;
  startTime: string;
  endTime: string;
}

export type UpdateBookingRequest = Partial<
  Omit<CreateBookingRequest, 'customerPhone' | 'customerEmail'>
> & {
  customerPhone?: string | null;
  customerEmail?: string | null;
};

export interface BookingFilters {
  date?: string;
  courtId?: number;
  status?: BookingStatus;
}

export interface AvailabilitySlot {
  startTime: string;
  endTime: string;
  available: boolean;
}

export interface CourtAvailability {
  courtId: number;
  date: string;
  slots: AvailabilitySlot[];
}

/* ---------------- Service ---------------- */

@Injectable({
  providedIn: 'root',
})
export class BookingService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000/api';

  /* ---------- Courts ---------- */

  getCourts(): Observable<Court[]> {
    return this.http.get<Court[]>(`${this.baseUrl}/courts`);
  }

  getCourt(id: number): Observable<Court> {
    return this.http.get<Court>(`${this.baseUrl}/courts/${id}`);
  }

  createCourt(payload: CreateCourtRequest): Observable<Court> {
    return this.http.post<Court>(`${this.baseUrl}/courts`, payload);
  }

  updateCourt(id: number, payload: UpdateCourtRequest): Observable<Court> {
    return this.http.put<Court>(`${this.baseUrl}/courts/${id}`, payload);
  }

  deleteCourt(id: number): Observable<Court> {
    return this.http.delete<Court>(`${this.baseUrl}/courts/${id}`);
  }

  getAvailability(
    courtId: number,
    date: string,
  ): Observable<CourtAvailability> {
    const params = new HttpParams().set('date', date);
    return this.http.get<CourtAvailability>(
      `${this.baseUrl}/courts/${courtId}/availability`,
      { params },
    );
  }

  /* ---------- Bookings ---------- */

  getBookings(filters: BookingFilters = {}): Observable<Booking[]> {
    let params = new HttpParams();

    if (filters.date) {
      params = params.set('date', filters.date);
    }
    if (filters.courtId != null) {
      params = params.set('courtId', filters.courtId.toString());
    }
    if (filters.status) {
      params = params.set('status', filters.status);
    }

    return this.http.get<Booking[]>(`${this.baseUrl}/bookings`, { params });
  }

  getBooking(id: number): Observable<Booking> {
    return this.http.get<Booking>(`${this.baseUrl}/bookings/${id}`);
  }

  createBooking(payload: CreateBookingRequest): Observable<Booking> {
    return this.http.post<Booking>(`${this.baseUrl}/bookings`, payload);
  }

  bookCourt(date: string, timeslot: string): Observable<Booking> {
    const match = timeslot.match(/^(\d{1,2}):00 (AM|PM)$/);
    if (!match) {
      throw new Error(`Invalid time slot: ${timeslot}`);
    }

    let hour = Number(match[1]);
    if (match[2] === 'PM' && hour !== 12) {
      hour += 12;
    } else if (match[2] === 'AM' && hour === 12) {
      hour = 0;
    }

    const startTime = `${hour.toString().padStart(2, '0')}:00`;
    const endTime = `${((hour + 1) % 24).toString().padStart(2, '0')}:00`;

    return this.createBooking({
      courtId: 1,
      customerName: 'Guest',
      date,
      startTime,
      endTime,
    });
  }

  updateBooking(
    id: number,
    payload: UpdateBookingRequest,
  ): Observable<Booking> {
    return this.http.put<Booking>(`${this.baseUrl}/bookings/${id}`, payload);
  }

  updateBookingStatus(id: number, status: BookingStatus): Observable<Booking> {
    return this.http.patch<Booking>(`${this.baseUrl}/bookings/${id}/status`, {
      status,
    });
  }

  cancelBooking(id: number): Observable<Booking> {
    return this.updateBookingStatus(id, 'cancelled');
  }

  completeBooking(id: number): Observable<Booking> {
    return this.updateBookingStatus(id, 'completed');
  }

  deleteBooking(id: number): Observable<Booking> {
    return this.http.delete<Booking>(`${this.baseUrl}/bookings/${id}`);
  }
}
