import {
  DEFAULT_VENUE_BOOKING_SETTINGS,
  type BookingRules,
} from '../court-book/booking-rules';
import { availabilityWindow, computeDayAvailability } from './availability';

const args = {
  date: { year: 2026, month: 12, day: 1 },
  timezone: 'Asia/Manila',
  now: new Date('2026-11-30T16:00:00Z'),
  rules: DEFAULT_VENUE_BOOKING_SETTINGS,
  courts: [{ id: 'court', name: 'Court 1', status: 'ACTIVE' as const }],
  occupied: [],
  rates: {
    hourlyRate: '800.00',
    eveningRate: '1000.00',
    eveningStartsAtMinute: 1020,
  },
};
function rulesWithWindow(
  opensAtMinute: number,
  closesAtMinute: number,
): BookingRules {
  return {
    ...args.rules,
    weeklyWindows: {
      ...args.rules.weeklyWindows,
      tuesday: { opensAtMinute, closesAtMinute },
    },
  };
}
describe('computeDayAvailability', () => {
  it('includes next-day slots up to the duration limit and applies occupancy', () => {
    const allDay = { opensAtMinute: 0, closesAtMinute: 0, isOpen24Hours: true };
    const rules: BookingRules = {
      ...args.rules,
      maxDurationHours: 3,
      weeklyWindows: {
        ...args.rules.weeklyWindows,
        tuesday: allDay,
        wednesday: allDay,
      },
    };
    const window = availabilityWindow(args.date, rules, true);
    expect(window).toEqual({ startMinute: 0, endMinute: 1560 });
    expect(availabilityWindow(args.date, rules)?.endMinute).toBe(1440);
    const [court] = computeDayAvailability({
      ...args,
      rules,
      window,
      occupied: [
        {
          courtId: 'court',
          start: new Date('2026-12-01T17:00:00Z'),
          end: new Date('2026-12-01T18:00:00Z'),
          kind: 'closed',
        },
      ],
    });
    expect(court.slots.slice(-3)).toMatchObject([
      { startMinute: 1380, state: 'available', price: '1000.00' },
      {
        startMinute: 1440,
        start: '2026-12-02T00:00:00+08:00',
        state: 'available',
        price: '800.00',
      },
      { startMinute: 1500, state: 'closed' },
    ]);
    rules.weeklyWindows.wednesday = args.rules.weeklyWindows.wednesday!;
    expect(availabilityWindow(args.date, rules, true)?.endMinute).toBe(1440);
  });
  it('marks hours before now as past', () => {
    const [court] = computeDayAvailability({
      ...args,
      now: new Date('2026-12-01T00:30:00Z'),
    });
    expect(court.slots.find((s) => s.startMinute === 480)?.state).toBe('past');
    expect(court.slots.find((s) => s.startMinute === 540)?.state).toBe(
      'available',
    );
  });
  it('marks maintenance courts closed', () => {
    const [court] = computeDayAvailability({
      ...args,
      courts: [{ ...args.courts[0], status: 'MAINTENANCE' }],
    });
    expect(court.slots.every((s) => s.state === 'closed')).toBe(true);
  });
  it('marks a held reservation as held and a confirmed one as booked', () => {
    const [court] = computeDayAvailability({
      ...args,
      occupied: [
        {
          courtId: 'court',
          start: new Date('2026-12-01T00:00:00Z'),
          end: new Date('2026-12-01T01:00:00Z'),
          kind: 'held',
        },
        {
          courtId: 'court',
          start: new Date('2026-12-01T01:00:00Z'),
          end: new Date('2026-12-01T02:00:00Z'),
          kind: 'booked',
        },
      ],
    });
    expect(court.slots.find((s) => s.startMinute === 480)?.state).toBe('held');
    expect(court.slots.find((s) => s.startMinute === 540)?.state).toBe(
      'booked',
    );
    expect(court.slots.find((s) => s.startMinute === 600)?.state).toBe(
      'available',
    );
  });
  it('marks only the overlapping court hour closed for a timed closure', () => {
    const [court] = computeDayAvailability({
      ...args,
      occupied: [
        {
          courtId: 'court',
          start: new Date('2026-12-01T02:30:00Z'),
          end: new Date('2026-12-01T03:00:00Z'),
          kind: 'closed',
        },
      ],
    });
    expect(court.slots.find((slot) => slot.startMinute === 600)?.state).toBe(
      'closed',
    );
    expect(court.slots.find((slot) => slot.startMinute === 660)?.state).toBe(
      'available',
    );
  });
  it('opening at 06:30 yields 06:30 as first slot', () => {
    expect(
      computeDayAvailability({ ...args, rules: rulesWithWindow(390, 0) })[0]
        .slots[0].startMinute,
    ).toBe(390);
  });
  it('alignment settings do not shift the opening-time grid', () => {
    const [court] = computeDayAvailability({
      ...args,
      rules: { ...rulesWithWindow(390, 0), startAlignment: 'HALF_HOUR' },
    });
    expect(court.slots.slice(0, 3).map((s) => s.startMinute)).toEqual([
      390, 450, 510,
    ]);
  });
  it('a closed weekday returns empty slots', () => {
    expect(
      computeDayAvailability({
        ...args,
        rules: {
          ...args.rules,
          weeklyWindows: { ...args.rules.weeklyWindows, tuesday: null },
        },
      }),
    ).toEqual([{ courtId: 'court', name: 'Court 1', slots: [] }]);
  });
  it('shows the final hour as selectable when it can continue a min-duration run', () => {
    const [court] = computeDayAvailability({
      ...args,
      rules: {
        ...rulesWithWindow(360, 1320),
        minDurationHours: 2,
      },
    });
    expect(court.slots[0]).toMatchObject({
      startMinute: 360,
      state: 'available',
    });
    expect(court.slots.at(-1)).toMatchObject({
      startMinute: 1260,
      state: 'available',
    });
  });
  it('a window crossing midnight yields startMinute above 1440 and ISO starts on the next date', () => {
    const [court] = computeDayAvailability({
      ...args,
      rules: rulesWithWindow(1080, 120),
    });
    expect(court.slots.map((s) => s.startMinute)).toEqual([
      1080, 1140, 1200, 1260, 1320, 1380, 1440, 1500,
    ]);
    expect(court.slots.at(-1)).toMatchObject({
      start: '2026-12-02T01:00:00+08:00',
      state: 'available',
      price: '800.00',
    });
  });
  it('uses venue timezone not UTC (Asia/Manila date near midnight UTC)', () => {
    const [court] = computeDayAvailability({
      ...args,
      now: new Date('2026-11-30T23:30:00Z'),
    });
    expect(court.slots.find((s) => s.startMinute === 420)).toMatchObject({
      start: '2026-12-01T07:00:00+08:00',
      state: 'past',
    });
    expect(court.slots.find((s) => s.startMinute === 480)?.state).toBe(
      'available',
    );
  });
  it('returns null prices without a rate and openplay for a public game', () => {
    const [court] = computeDayAvailability({
      ...args,
      rates: { ...args.rates, hourlyRate: null },
      occupied: [
        {
          courtId: 'court',
          start: new Date('2026-11-30T22:00:00Z'),
          end: new Date('2026-11-30T23:00:00Z'),
          kind: 'openplay',
        },
      ],
    });
    expect(court.slots[0]).toMatchObject({ state: 'openplay', price: null });
  });
});

describe('opening-time grid', () => {
  it.each(['HOUR', 'HALF_HOUR'] as const)(
    'uses a single :30 grid regardless of %s alignment',
    (startAlignment) => {
      const [court] = computeDayAvailability({
        ...args,
        rules: { ...rulesWithWindow(450, 660), startAlignment },
      });
      expect(court.slots.map((slot) => slot.startMinute)).toEqual([
        450, 510, 570,
      ]);
      expect(court.slots.every((slot) => slot.state === 'available')).toBe(
        true,
      );
    },
  );
  it('uses :00 openings and omits incomplete closing hours', () => {
    expect(
      computeDayAvailability({
        ...args,
        rules: rulesWithWindow(420, 645),
      })[0].slots.map((slot) => slot.startMinute),
    ).toEqual([420, 480, 540]);
  });
  it('continues an overnight :30 grid into the following date', () => {
    const [court] = computeDayAvailability({
      ...args,
      rules: rulesWithWindow(1170, 150),
    });
    expect(court.slots.map((slot) => slot.startMinute)).toEqual([
      1170, 1230, 1290, 1350, 1410, 1470, 1530,
    ]);
    expect(court.slots.at(-1)?.start).toBe('2026-12-02T01:30:00+08:00');
  });
  it('blocks every online slot overlapped by an off-grid manual booking', () => {
    const [court] = computeDayAvailability({
      ...args,
      rules: rulesWithWindow(450, 660),
      occupied: [
        {
          courtId: 'court',
          start: new Date('2026-12-01T00:00Z'),
          end: new Date('2026-12-01T01:00Z'),
          kind: 'booked',
        },
      ],
    });
    expect(court.slots.map((slot) => slot.state)).toEqual([
      'booked',
      'booked',
      'available',
    ]);
  });
  it('does not add a half-hour phase to continuously open midnight days', () => {
    const allDay = { opensAtMinute: 0, closesAtMinute: 0, isOpen24Hours: true };
    const rules: BookingRules = {
      ...args.rules,
      startAlignment: 'HALF_HOUR',
      maxDurationHours: 3,
      weeklyWindows: {
        ...args.rules.weeklyWindows,
        tuesday: allDay,
        wednesday: allDay,
      },
    };
    const window = availabilityWindow(args.date, rules, true);
    const [court] = computeDayAvailability({ ...args, rules, window });
    expect(window?.endMinute).toBe(1560);
    expect(court.slots.map((slot) => slot.startMinute).slice(-3)).toEqual([
      1380, 1440, 1500,
    ]);
  });
});
