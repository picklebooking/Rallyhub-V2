import {
  DEFAULT_VENUE_BOOKING_SETTINGS,
  evaluateBookingRules,
  type BookingRules,
} from '../court-book/booking-rules';
import { priceBooking } from '../court-book/pricing';
import {
  availabilityWindow,
  computeDayAvailability,
  countOpenHours,
} from './availability';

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
  it('opening at 06:30 yields 07:00 as first slot', () => {
    expect(
      computeDayAvailability({ ...args, rules: rulesWithWindow(390, 0) })[0]
        .slots[0].startMinute,
    ).toBe(420);
  });
  it('a HALF_HOUR venue emits one-hour tiles every thirty minutes', () => {
    const [court] = computeDayAvailability({
      ...args,
      rules: { ...rulesWithWindow(390, 0), startAlignment: 'HALF_HOUR' },
    });
    expect(court.slots.slice(0, 3).map((s) => s.startMinute)).toEqual([
      390, 420, 450,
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

describe('half-hour availability', () => {
  it('emits a half-hour start accepted by booking rules with per-start-hour pricing', () => {
    const rules: BookingRules = {
      ...rulesWithWindow(990, 1260),
      startAlignment: 'HALF_HOUR',
    };
    const slot = computeDayAvailability({ ...args, rules })[0].slots[0];
    expect(slot.startMinute).toBe(990);
    expect(
      evaluateBookingRules({
        start: new Date(slot.start),
        durationHours: 2,
        now: args.now,
        timeZone: args.timezone,
        rules,
      }),
    ).toBeNull();
    expect(
      priceBooking({
        ...args.rates,
        startMinuteOfDay: slot.startMinute,
        durationHours: 2,
      }),
    ).toBe('1800.00');
  });
  it('counts non-overlapping hours per court, independent of input ordering', () => {
    expect(countOpenHours([540, 570, 600, 630])).toBe(2);
    expect(countOpenHours([630, 540, 600, 540])).toBe(2);
    expect(countOpenHours([])).toBe(0);
    expect(countOpenHours([1410, 1470, 1500])).toBe(2);
  });
  it.each([435, 450])(
    'rounds opening %i up to 07:30 and omits an unfinished closing tile',
    (opening) => {
      const [court] = computeDayAvailability({
        ...args,
        rules: {
          ...rulesWithWindow(opening, 1260),
          startAlignment: 'HALF_HOUR',
        },
      });
      expect(court.slots[0].startMinute).toBe(450);
      expect(court.slots.at(-1)?.startMinute).toBe(1200);
      expect(court.slots.some((slot) => slot.startMinute === 1230)).toBe(false);
    },
  );
  it('preserves hourly closing behavior including its final closed tile', () => {
    const [court] = computeDayAvailability({
      ...args,
      rules: rulesWithWindow(420, 1275),
    });
    expect(court.slots.at(-1)).toMatchObject({
      startMinute: 1260,
      state: 'closed',
    });
  });
  it.each(['booked', 'held', 'openplay', 'closed'] as const)(
    'blocks all and only tiles overlapping a %s range',
    (kind) => {
      const [court] = computeDayAvailability({
        ...args,
        rules: { ...rulesWithWindow(420, 600), startAlignment: 'HALF_HOUR' },
        occupied: [
          {
            courtId: 'court',
            start: new Date('2026-12-01T00:00Z'),
            end: new Date('2026-12-01T01:00Z'),
            kind,
          },
        ],
      });
      expect(court.slots.map((s) => [s.startMinute, s.state])).toEqual([
        [420, 'available'],
        [450, kind],
        [480, kind],
        [510, kind],
        [540, 'available'],
      ]);
    },
  );
  it('half-hour occupancy still blocks both neighboring hourly tiles', () => {
    const [court] = computeDayAvailability({
      ...args,
      rules: rulesWithWindow(420, 600),
      occupied: [
        {
          courtId: 'court',
          start: new Date('2026-11-30T23:30Z'),
          end: new Date('2026-12-01T00:30Z'),
          kind: 'booked',
        },
      ],
    });
    expect(court.slots.map((s) => s.state)).toEqual([
      'booked',
      'booked',
      'available',
    ]);
  });
  it.each([1, 3])(
    'extends midnight occupancy with maximum %i hours',
    (maximum) => {
      const allDay = {
        opensAtMinute: 0,
        closesAtMinute: 0,
        isOpen24Hours: true,
      };
      const rules: BookingRules = {
        ...args.rules,
        minDurationHours: 1,
        maxDurationHours: maximum,
        startAlignment: 'HALF_HOUR',
        weeklyWindows: {
          ...args.rules.weeklyWindows,
          tuesday: allDay,
          wednesday: allDay,
        },
      };
      const window = availabilityWindow(args.date, rules, true);
      expect(window?.endMinute).toBe(1440 + (maximum - 1) * 60 + 30);
      const [court] = computeDayAvailability({ ...args, rules, window });
      expect(court.slots.find((slot) => slot.startMinute === 1410)?.state).toBe(
        'available',
      );
      const [occupied] = computeDayAvailability({
        ...args,
        rules,
        window,
        occupied: [
          {
            courtId: 'court',
            start: new Date('2026-12-01T16:00Z'),
            end: new Date('2026-12-01T16:30Z'),
            kind: 'booked',
          },
        ],
      });
      expect(
        occupied.slots.find((slot) => slot.startMinute === 1410)?.state,
      ).toBe('booked');
      rules.weeklyWindows.wednesday = null;
      const closedWindow = availabilityWindow(args.date, rules, true);
      expect(closedWindow?.endMinute).toBe(1440);
      expect(
        computeDayAvailability({
          ...args,
          rules,
          window: closedWindow,
        })[0].slots.some((slot) => slot.startMinute === 1410),
      ).toBe(false);
    },
  );
});
