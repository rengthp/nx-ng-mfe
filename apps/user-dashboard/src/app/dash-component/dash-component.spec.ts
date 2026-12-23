import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Booking } from 'booking-service';
import { DashComponent } from './dash-component';

describe('DashComponent', () => {
  let fixture: ComponentFixture<DashComponent>;
  let component: DashComponent;
  let httpMock: HttpTestingController;

  const dateOffset = (days: number): string => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      '0',
    )}-${String(date.getDate()).padStart(2, '0')}`;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, DashComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(DashComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    httpMock
      .expectOne('http://localhost:3000/api/bookings?status=confirmed')
      .flush([
        {
          id: 1,
          courtId: 3,
          customerName: 'Player One',
          customerEmail: 'demo@example.com',
          customerPhone: null,
          date: dateOffset(2),
          startTime: '10:00',
          endTime: '11:00',
          status: 'confirmed',
          createdAt: new Date().toISOString(),
        },
        {
          id: 2,
          courtId: 3,
          customerName: 'Past Player',
          customerEmail: 'demo@example.com',
          customerPhone: null,
          date: dateOffset(-1),
          startTime: '10:00',
          endTime: '11:00',
          status: 'confirmed',
          createdAt: new Date().toISOString(),
        },
      ] satisfies Booking[]);
    httpMock.expectOne('http://localhost:3000/api/courts').flush([]);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('shows only confirmed bookings scheduled for today or later', () => {
    expect(component.upcomingBookings.map((booking) => booking.id)).toEqual([
      1,
    ]);
    expect(component.nextBooking?.id).toBe(1);
  });
});
