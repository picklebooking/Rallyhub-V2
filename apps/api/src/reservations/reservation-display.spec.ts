import { reservationDisplay } from './reservation-display';
describe('Hosted reservation presentation', () => {
  it('names a hosted game and treats its zero charge as settled without changing stored payment flags', () => {
    const row = {
      user: null,
      guestName: null,
      bookings: [{ isVenueHosted: true, isPaid: false }],
    };
    expect(reservationDisplay(row)).toEqual({
      name: 'Venue-hosted Open Play',
      isPaid: true,
      isVenueHosted: true,
    });
    expect(row.bookings[0].isPaid).toBe(false);
  });
  it('keeps ordinary walk-ins unpaid', () => {
    expect(
      reservationDisplay({
        user: null,
        guestName: 'Ana',
        bookings: [{ isVenueHosted: false, isPaid: false }],
      }),
    ).toEqual({ name: 'Ana', isPaid: false, isVenueHosted: false });
  });
});
