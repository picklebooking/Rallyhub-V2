import { priceBooking, priceHour } from './pricing';

const rates = {
  hourlyRate: '800.10',
  eveningRate: '1000.20',
  eveningStartsAtMinute: 1020,
};
describe('pricing', () => {
  it('priceBooking charges evening rate from 17:00 hour start', () => {
    expect(
      priceBooking({ ...rates, startMinuteOfDay: 1020, durationHours: 2 }),
    ).toBe('2000.40');
    expect(priceHour({ ...rates, startMinute: 1020 })).toBe('1000.20');
  });
  it('priceBooking falls back to hourly when evening rate is null', () => {
    expect(
      priceBooking({
        ...rates,
        eveningRate: null,
        startMinuteOfDay: 1020,
        durationHours: 3,
      }),
    ).toBe('2400.30');
  });
  it('priceBooking sums a booking that crosses the evening boundary', () => {
    expect(
      priceBooking({ ...rates, startMinuteOfDay: 960, durationHours: 2 }),
    ).toBe('1800.30');
  });
  it('resets evening pricing after midnight', () => {
    expect(
      priceBooking({ ...rates, startMinuteOfDay: 1380, durationHours: 2 }),
    ).toBe('1800.30');
  });
});
