import { Prisma } from '../generated/prisma/client';
import { courtRates, priceBooking, priceHour } from './pricing';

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

describe('courtRates', () => {
  const premium = {
    isPremium: true,
    hourlyRate: new Prisma.Decimal('1200'),
    eveningRate: new Prisma.Decimal('1500'),
  };

  it('uses a premium court’s own rates, keeping the venue’s evening start', () => {
    expect(courtRates(rates, premium)).toEqual({
      hourlyRate: '1200.00',
      eveningRate: '1500.00',
      eveningStartsAtMinute: 1020,
    });
  });

  it('charges a premium court’s day rate all day when it has no evening rate', () => {
    const own = courtRates(rates, { ...premium, eveningRate: null });
    expect(priceHour({ ...own, startMinute: 1080 })).toBe('1200.00');
  });

  it.each([
    ['a standard court', { ...premium, isPremium: false }],
    ['a premium court with no rate set', { ...premium, hourlyRate: null }],
    ['a court that could not be read', null],
  ])('uses the venue rates for %s', (_, court) => {
    expect(courtRates(rates, court)).toEqual(rates);
  });
});
