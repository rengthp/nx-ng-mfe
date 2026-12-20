import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import {
  BookingService,
  Booking,
  Court,
  CourtAvailability
} from './booking.service';

describe('BookingService', () => {
  let service: BookingService;
  let httpMock: HttpTestingController;

  const baseUrl = 'http://localhost:3000/api';

  const mockCourt: Court = {
    id: 1,
    name: 'Court A',
    sport: 'Tennis',
    surface: 'Hard',
    hourlyRate: 25,
    active: true
  };

  const mockBooking: Booking = {
    id: 1,
    courtId: 1,
    customerName: 'John Doe',
    customerEmail: 'john@example.com',
    date: '2026-12-15',
    startTime: '10:00',
    endTime: '11:00',
    status: 'confirmed',
    createdAt: '2026-12-13T10:00:00.000Z'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [BookingService]
    });

    service = TestBed.inject(BookingService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  /* ---------- Courts ---------- */

  it('should retrieve all courts', () => {
    service.getCourts().subscribe((courts) => {
      expect(courts).toEqual([mockCourt]);
    });

    const req = httpMock.expectOne(`${baseUrl}/courts`);
    expect(req.request.method).toBe('GET');
    req.flush([mockCourt]);
  });

  it('should retrieve a single court', () => {
    service.getCourt(1).subscribe((court) => {
      expect(court).toEqual(mockCourt);
    });

    const req = httpMock.expectOne(`${baseUrl}/courts/1`);
    expect(req.request.method).toBe('GET');
    req.flush(mockCourt);
  });

  it('should create a court', () => {
    const payload = {
      name: 'Court C',
      sport: 'Badminton',
      surface: 'Indoor',
      hourlyRate: 20
    };
    const created: Court = { id: 3, active: true, ...payload };

    service.createCourt(payload).subscribe((court) => {
      expect(court).toEqual(created);
    });

    const req = httpMock.expectOne(`${baseUrl}/courts`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(created, { status: 201, statusText: 'Created' });
  });

  it('should update a court', () => {
    const changes = { hourlyRate: 30 };
    const updated: Court = { ...mockCourt, ...changes };

    service.updateCourt(1, changes).subscribe((court) => {
      expect(court).toEqual(updated);
    });

    const req = httpMock.expectOne(`${baseUrl}/courts/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(changes);
    req.flush(updated);
  });

  it('should delete a court', () => {
    service.deleteCourt(1).subscribe((court) => {
      expect(court).toEqual(mockCourt);
    });

    const req = httpMock.expectOne(`${baseUrl}/courts/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(mockCourt);
  });

  it('should retrieve court availability for a date', () => {
    const availability: CourtAvailability = {
      courtId: 1,
      date: '2026-12-15',
      slots: [
        { startTime: '10:00', endTime: '11:00', available: false },
        { startTime: '11:00', endTime: '12:00', available: true }
      ]
    };

    service.getAvailability(1, '2026-12-15').subscribe((result) => {
      expect(result).toEqual(availability);
    });

    const req = httpMock.expectOne(
      (request) =>
        request.url === `${baseUrl}/courts/1/availability` &&
        request.params.get('date') === '2026-12-15'
    );
    expect(req.request.method).toBe('GET');
    req.flush(availability);
  });

  /* ---------- Bookings ---------- */

  it('should retrieve bookings with filters', () => {
    service
      .getBookings({ date: '2026-12-15', courtId: 1, status: 'confirmed' })
      .subscribe((bookings) => {
        expect(bookings).toEqual([mockBooking]);
      });

    const req = httpMock.expectOne(`${baseUrl}/bookings`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('date')).toBe('2026-12-15');
    expect(req.request.params.get('courtId')).toBe('1');
    expect(req.request.params.get('status')).toBe('confirmed');
    req.flush([mockBooking]);
  });

  it('should retrieve bookings without filters', () => {
    service.getBookings().subscribe((bookings) => {
      expect(bookings).toEqual([mockBooking]);
    });

    const req = httpMock.expectOne(`${baseUrl}/bookings`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys().length).toBe(0);
    req.flush([mockBooking]);
  });

  it('should retrieve a single booking', () => {
    service.getBooking(1).subscribe((booking) => {
      expect(booking).toEqual(mockBooking);
    });

    const req = httpMock.expectOne(`${baseUrl}/bookings/1`);
    expect(req.request.method).toBe('GET');
    req.flush(mockBooking);
  });

  it('should create a booking', () => {
    const payload = {
      courtId: 1,
      customerName: 'Alex Rivera',
      customerPhone: '+1 555 0100',
      customerEmail: 'alex@example.com',
      date: '2026-12-16',
      startTime: '14:00',
      endTime: '15:00'
    };
    const created: Booking = {
      id: 2,
      ...payload,
      customerEmail: payload.customerEmail,
      status: 'confirmed',
      createdAt: '2026-12-13T10:00:00.000Z'
    };

    service.createBooking(payload).subscribe((booking) => {
      expect(booking).toEqual(created);
    });

    const req = httpMock.expectOne(`${baseUrl}/bookings`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(created, { status: 201, statusText: 'Created' });
  });

  it('should update or reschedule a booking', () => {
    const changes = { startTime: '11:00', endTime: '12:00' };
    const updated: Booking = { ...mockBooking, ...changes };

    service.updateBooking(1, changes).subscribe((booking) => {
      expect(booking).toEqual(updated);
    });

    const req = httpMock.expectOne(`${baseUrl}/bookings/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(changes);
    req.flush(updated);
  });

  it('should update a booking status', () => {
    const updated: Booking = { ...mockBooking, status: 'completed' };

    service.updateBookingStatus(1, 'completed').subscribe((booking) => {
      expect(booking.status).toBe('completed');
    });

    const req = httpMock.expectOne(`${baseUrl}/bookings/1/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'completed' });
    req.flush(updated);
  });

  it('should cancel a booking through the convenience method', () => {
    const cancelled: Booking = { ...mockBooking, status: 'cancelled' };

    service.cancelBooking(1).subscribe((booking) => {
      expect(booking.status).toBe('cancelled');
    });

    const req = httpMock.expectOne(`${baseUrl}/bookings/1/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'cancelled' });
    req.flush(cancelled);
  });

  it('should handle a 409 conflict when a slot is already booked', () => {
    const payload = {
      courtId: 1,
      customerName: 'Alex Rivera',
      date: '2026-12-15',
      startTime: '10:30',
      endTime: '11:30'
    };

    service.createBooking(payload).subscribe({
      next: () => fail('Expected a conflict error'),
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error.error).toBe(
          'This court is already booked during that time'
        );
      }
    });

    const req = httpMock.expectOne(`${baseUrl}/bookings`);
    expect(req.request.method).toBe('POST');
    req.flush(
      { error: 'This court is already booked during that time' },
      { status: 409, statusText: 'Conflict' }
    );
  });

  it('should delete a booking', () => {
    service.deleteBooking(1).subscribe((booking) => {
      expect(booking).toEqual(mockBooking);
    });

    const req = httpMock.expectOne(`${baseUrl}/bookings/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(mockBooking);
  });
});