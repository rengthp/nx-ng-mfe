import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Booking } from 'booking-service';
import { BookingDetails } from './booking-ui';

describe('BookingDetails', () => {
  let component: BookingDetails;
  let fixture: ComponentFixture<BookingDetails>;

  const booking: Booking = {
    id: 7,
    courtId: 3,
    customerName: 'Demo Player',
    customerEmail: 'demo@example.com',
    customerPhone: null,
    date: '2026-12-20',
    startTime: '10:00',
    endTime: '11:00',
    status: 'confirmed',
    createdAt: '2026-12-19T10:00:00.000Z',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookingDetails],
    }).compileComponents();

    fixture = TestBed.createComponent(BookingDetails);
    fixture.componentRef.setInput('booking', booking);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('shows booking details and emits edits without changing a locked court or email', () => {
    expect(fixture.nativeElement.textContent).toContain('Demo Player');

    component.canChangeCourt = false;
    component.canChangeEmail = false;
    component.startEditing();
    const draft = component.editDraft;
    if (!draft) {
      throw new Error('Booking edit form was not initialized');
    }
    draft.customerPhone = '555-0100';
    draft.startTime = '11:00';
    draft.endTime = '12:00';
    const save = jest.fn();
    component.save.subscribe(save);

    component.saveBooking();

    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        customerPhone: '555-0100',
        startTime: '11:00',
        endTime: '12:00',
        courtId: undefined,
        customerEmail: undefined,
      }),
    );
  });
});
