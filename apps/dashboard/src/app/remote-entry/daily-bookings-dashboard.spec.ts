import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DailyBookingsDashboard } from './daily-bookings-dashboard';
import { Booking, Court } from 'booking-service';

describe('DailyBookingsDashboard', () => {
  let fixture: ComponentFixture<DailyBookingsDashboard>;
  let component: DailyBookingsDashboard;
  let httpMock: HttpTestingController;

  const courts: Court[] = [
    {
      id: 1,
      name: 'Court A',
      sport: 'Tennis',
      surface: 'Hard',
      hourlyRate: 100,
      active: true,
    },
    {
      id: 2,
      name: 'Court B',
      sport: 'Badminton',
      surface: 'Synthetic',
      hourlyRate: 200,
      active: true,
    },
  ];

  const bookings: Booking[] = [
    {
      id: 1,
      courtId: 1,
      customerName: 'John Doe',
      customerEmail: 'john@example.com',
      customerPhone: null,
      date: '2026-12-20',
      startTime: '09:00',
      endTime: '10:00',
      status: 'confirmed',
      createdAt: '2026-12-19T10:00:00.000Z',
    },
    {
      id: 2,
      courtId: 2,
      customerName: 'Maya Chen',
      customerEmail: 'maya@example.com',
      customerPhone: null,
      date: '2026-12-21',
      startTime: '10:00',
      endTime: '11:30',
      status: 'completed',
      createdAt: '2026-12-19T10:00:00.000Z',
    },
    {
      id: 3,
      courtId: 1,
      customerName: 'Sam Rivera',
      customerEmail: 'sam@example.com',
      customerPhone: null,
      date: '2026-12-21',
      startTime: '12:00',
      endTime: '13:00',
      status: 'cancelled',
      createdAt: '2026-12-19T10:00:00.000Z',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, DailyBookingsDashboard],
    }).compileComponents();

    fixture = TestBed.createComponent(DailyBookingsDashboard);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    httpMock.expectOne('http://localhost:3000/api/courts').flush(courts);
    httpMock.expectOne('http://localhost:3000/api/bookings').flush(bookings);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('filters schedules by court, status, and customer search', () => {
    component.selectedDate = '2026-12-20';
    component.scheduleView = 'week';
    component.selectedCourtId = 1;
    component.selectedStatus = 'confirmed';
    component.customerSearch = 'john@';

    expect(component.visibleBookings.map((booking) => booking.id)).toEqual([1]);
  });

  it('builds a full week and a Monday-aligned month calendar', () => {
    component.selectedDate = '2026-12-20';
    component.scheduleView = 'week';
    expect(component.scheduleDates).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);

    component.scheduleView = 'month';
    expect(component.monthGridDates[0]).toBe('2026-11-30');
    expect(component.monthGridDates).toContain('2026-12-31');
    expect(component.monthGridDates.length % 7).toBe(0);
  });

  it('summarizes revenue and court utilization over the selected date range', () => {
    component.analyticsStartDate = '2026-12-20';
    component.analyticsEndDate = '2026-12-21';

    expect(component.analyticsBookings).toHaveLength(2);
    expect(component.analyticsRevenue).toBe(400);
    expect(component.analyticsBookedHours).toBe(2.5);
    expect(component.analyticsUtilization).toBe(4);
  });

  it('updates a booking and reflects the service response in the schedule', () => {
    component.openBooking(bookings[0]);
    component.startEditing();
    const draft = component.editDraft;
    if (!draft) {
      throw new Error('Booking edit form was not initialized');
    }
    draft.startTime = '11:00';
    draft.endTime = '12:00';
    component.saveBooking();

    const request = httpMock.expectOne('http://localhost:3000/api/bookings/1');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.startTime).toBe('11:00');
    request.flush({ ...bookings[0], startTime: '11:00', endTime: '12:00' });

    expect(component.selectedBooking?.startTime).toBe('11:00');
    expect(component.bookings[0].startTime).toBe('11:00');
  });
});
