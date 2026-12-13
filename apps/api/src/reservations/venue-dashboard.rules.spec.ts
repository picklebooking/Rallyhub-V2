import type { CourtStatus, ReservationStatus } from '@workspace/shared';
import type { LocalDate } from '../court-book/booking-rules';
import {
  buildCourtBlocks,
  buildCancelledBlocks,
  buildKpis,
  buildPulse,
  buildRevenueByDay,
  dayWindow,
  isLiveItem,
  type DashboardItem,
} from './venue-dashboard.rules';

const now = new Date('2026-11-29T00:00:00.000Z');
const date: LocalDate = { year: 2026, month: 11, day: 29 };

function item(args: Partial<DashboardItem> = {}): DashboardItem {
  return {
    reservationId: 'reservation-1',
    reference: 'RH-1',
    status: 'CONFIRMED',
    courtId: 'court-1',
    start: new Date('2026-11-29T01:00:00.000Z'),
    end: new Date('2026-11-29T02:00:00.000Z'),
    price: '100.00',
    playerName: 'Player One',
    holdExpiresAt: null,
    ...args,
  };
}

describe('venue dashboard rules', () => {
  it('uses venue-local midnight boundaries for Asia/Manila', () => {
    expect(dayWindow(date, 'Asia/Manila')).toEqual({
      start: new Date('2026-11-28T16:00:00.000Z'),
      end: new Date('2026-11-29T16:00:00.000Z'),
    });
  });

  it('attributes a 23:30 local item to its local day in revenue', () => {
    const result = buildRevenueByDay(
      [item({ start: new Date('2026-11-29T15:30:00.000Z'), price: '123.45' })],
      date,
      'Asia/Manila',
      7,
    );
    expect(result).toHaveLength(7);
    expect(result.at(-1)).toEqual({ date: '2026-11-29', revenue: '123.45' });
  });

  it('excludes awaiting-payment items whose hold has expired', () => {
    expect(
      isLiveItem(
        item({ status: 'AWAITING_PAYMENT', holdExpiresAt: new Date(+now - 1) }),
        now,
      ),
    ).toBe(false);
  });

  it('counts a two-court reservation once but both items in court hours', () => {
    const items = [
      item({
        courtId: 'court-1',
        start: new Date('2026-11-29T01:00:00Z'),
        end: new Date('2026-11-29T02:00:00Z'),
      }),
      item({
        courtId: 'court-2',
        start: new Date('2026-11-29T02:00:00Z'),
        end: new Date('2026-11-29T04:00:00Z'),
      }),
    ];
    const kpis = buildKpis({
      items,
      courts: [
        { id: 'court-1', status: 'ACTIVE' },
        { id: 'court-2', status: 'ACTIVE' },
      ],
      window: { startMinute: 0, endMinute: 1440 },
      day: dayWindow(date, 'UTC'),
      date,
      timezone: 'UTC',
      now,
      pendingSubmittedAt: [],
    });
    expect(kpis.bookings).toEqual({ total: 1, confirmed: 1, notYetPaid: 0 });
    expect(kpis.courtHoursBooked).toBe(3);
  });

  it('hosted games occupy court hours without adding booking or revenue totals', () => {
    const kpis = buildKpis({
      items: [item({ isVenueHosted: true, price: '999.00' })],
      courts: [{ id: 'court-1', status: 'ACTIVE' }],
      window: { startMinute: 0, endMinute: 1440 },
      day: dayWindow(date, 'UTC'),
      date,
      timezone: 'UTC',
      now,
      pendingSubmittedAt: [],
    });
    expect(kpis.bookings.total).toBe(0);
    expect(kpis.revenue).toBe('0.00');
    expect(kpis.courtHoursBooked).toBe(1);
  });

  it('excludes maintenance courts from open hours', () => {
    const kpis = buildKpis({
      items: [],
      courts: [
        { id: 'active', status: 'ACTIVE' },
        { id: 'maintenance', status: 'MAINTENANCE' },
      ],
      window: { startMinute: 360, endMinute: 420 },
      day: dayWindow(date, 'UTC'),
      date,
      timezone: 'UTC',
      now,
      pendingSubmittedAt: [],
    });
    expect(kpis.courtHoursOpen).toBe(1);
  });

  it('excludes bookings on non-active courts from booked hours', () => {
    const kpis = buildKpis({
      items: [item({ courtId: 'maintenance' })],
      courts: [{ id: 'maintenance', status: 'MAINTENANCE' }],
      window: { startMinute: 0, endMinute: 1440 },
      day: dayWindow(date, 'UTC'),
      date,
      timezone: 'UTC',
      now,
      pendingSubmittedAt: [],
    });
    expect(kpis.courtHoursBooked).toBe(0);
  });

  it('returns closed utilization without NaN when there is no window', () => {
    const kpis = buildKpis({
      items: [],
      courts: [{ id: 'active', status: 'ACTIVE' }],
      window: null,
      day: dayWindow(date, 'UTC'),
      date,
      timezone: 'UTC',
      now,
      pendingSubmittedAt: [],
    });
    expect(kpis.utilization).toBeNull();
    expect(kpis.courtHoursOpen).toBe(0);
    expect(Number.isNaN(kpis.courtHoursBooked)).toBe(false);
  });

  it('counts revenue only for confirmed items', () => {
    const kpis = buildKpis({
      items: [
        item({ price: '10.25' }),
        item({
          reservationId: 'submitted',
          status: 'PAYMENT_SUBMITTED',
          price: '99.00',
        }),
      ],
      courts: [],
      window: null,
      day: dayWindow(date, 'UTC'),
      date,
      timezone: 'UTC',
      now,
      pendingSubmittedAt: [],
    });
    expect(kpis.revenue).toBe('10.25');
  });

  it('compares revenue with the same local weekday one week earlier', () => {
    const kpis = buildKpis({
      items: [
        item({ start: new Date('2026-11-22T15:30:00Z'), price: '50.00' }),
        item({
          reservationId: 'current',
          start: new Date('2026-11-29T15:30:00Z'),
          price: '51.25',
        }),
      ],
      courts: [],
      window: null,
      day: dayWindow(date, 'Asia/Manila'),
      date,
      timezone: 'Asia/Manila',
      now,
      pendingSubmittedAt: [],
    });
    expect(kpis.revenueDeltaPercent).toBe(3);
  });

  it('returns null oldest waiting time when no payment was submitted', () => {
    const kpis = buildKpis({
      items: [],
      courts: [],
      window: null,
      day: dayWindow(date, 'UTC'),
      date,
      timezone: 'UTC',
      now,
      pendingSubmittedAt: [],
    });
    expect(kpis.paymentsToVerify.oldestWaitingMinutes).toBeNull();
  });

  it('builds sorted day blocks only for live items', () => {
    const statuses: ReservationStatus[] = ['CONFIRMED', 'EXPIRED'];
    const courts: { id: string; name: string; status: CourtStatus }[] = [
      { id: 'court-1', name: 'Court 1', status: 'ACTIVE' },
    ];
    const result = buildCourtBlocks(
      [
        item({
          start: new Date('2026-11-29T03:00:00Z'),
          end: new Date('2026-11-29T04:00:00Z'),
          status: statuses[0],
        }),
        item({
          reservationId: 'expired',
          start: new Date('2026-11-29T01:00:00Z'),
          end: new Date('2026-11-29T02:00:00Z'),
          status: statuses[1],
        }),
      ],
      courts,
      dayWindow(date, 'UTC'),
      now,
    );
    expect(result[0]?.blocks.map((block) => block.reference)).toEqual(['RH-1']);
  });
});

describe('venue pulse rules', () => {
  const today: LocalDate = { year: 2026, month: 11, day: 5 };
  // Manila is UTC+8, so 02:00Z is 10:00 local on the same day.
  const at = (iso: string): Date => new Date(iso);

  it('sums confirmed revenue by local play date and compares the same elapsed days', () => {
    const result = buildPulse({
      items: [
        item({ start: at('2026-11-01T02:00:00Z'), price: '400.00' }),
        item({ start: at('2026-11-05T02:00:00Z'), price: '600.00' }),
        item({ start: at('2026-10-02T02:00:00Z'), price: '500.00' }),
        item({ start: at('2026-10-05T02:00:00Z'), price: '500.00' }),
        // after the compared window, must not count
        item({ start: at('2026-10-06T02:00:00Z'), price: '900.00' }),
      ],
      today,
      timezone: 'Asia/Manila',
      now: at('2026-11-05T05:00:00Z'),
    });
    expect(result.revenue).toBe('1000.00');
    expect(result.previousRevenue).toBe('1000.00');
    expect(result.deltaPercent).toBe(0);
    expect(result.elapsedDays).toBe(5);
    expect(result.daily).toHaveLength(5);
    expect(result.daily[0]).toEqual({
      day: 1,
      revenue: '400.00',
      previousRevenue: '0.00',
    });
    expect(result.daily[4]).toEqual({
      day: 5,
      revenue: '1000.00',
      previousRevenue: '1000.00',
    });
  });

  it('reports growth with one decimal and null when last month had nothing', () => {
    const up = buildPulse({
      items: [
        item({ start: at('2026-11-02T02:00:00Z'), price: '1140.00' }),
        item({ start: at('2026-10-02T02:00:00Z'), price: '1000.00' }),
      ],
      today,
      timezone: 'Asia/Manila',
      now: at('2026-11-05T05:00:00Z'),
    });
    expect(up.deltaPercent).toBe(14);
    const none = buildPulse({
      items: [item({ start: at('2026-11-02T02:00:00Z') })],
      today,
      timezone: 'Asia/Manila',
      now: at('2026-11-05T05:00:00Z'),
    });
    expect(none.deltaPercent).toBeNull();
  });

  it('ignores unconfirmed items in revenue and totals them as awaiting', () => {
    const result = buildPulse({
      items: [
        item({
          reservationId: 'r-a',
          status: 'PAYMENT_SUBMITTED',
          start: at('2026-11-03T02:00:00Z'),
          price: '300.00',
        }),
        item({
          reservationId: 'r-b',
          status: 'AWAITING_PAYMENT',
          holdExpiresAt: new Date('2026-11-05T06:00:00Z'),
          start: at('2026-11-20T02:00:00Z'),
          price: '200.00',
        }),
        item({
          reservationId: 'r-c',
          status: 'AWAITING_PAYMENT',
          holdExpiresAt: new Date('2026-11-05T04:00:00Z'),
          start: at('2026-11-21T02:00:00Z'),
          price: '999.00',
        }),
      ],
      today,
      timezone: 'Asia/Manila',
      now: at('2026-11-05T05:00:00Z'),
    });
    expect(result.revenue).toBe('0.00');
    expect(result.awaiting).toEqual({ count: 2, value: '500.00' });
  });

  it('clamps the comparison when last month is shorter', () => {
    const result = buildPulse({
      items: [],
      today: { year: 2026, month: 3, day: 31 },
      timezone: 'Asia/Manila',
      now: at('2026-03-31T05:00:00Z'),
    });
    expect(result.elapsedDays).toBe(31);
    expect(result.previousElapsedDays).toBe(28);
    expect(result.daily).toHaveLength(31);
    expect(result.daily[28]?.previousRevenue).toBeNull();
  });
});

describe('cancelled schedule overlays', () => {
  it('selects cancelled items by court and day, leaving occupancy empty', () => {
    const day = dayWindow(date, 'Asia/Manila');
    const cancelled = item({ status: 'CANCELLED', playerName: 'Guest' });
    const items = [
      cancelled,
      item({ status: 'EXPIRED' }),
      item({ status: 'CANCELLED', courtId: 'other' }),
      item({
        status: 'CANCELLED',
        start: day.end,
        end: new Date(+day.end + 3600000),
      }),
    ];
    expect(buildCancelledBlocks(items, 'court-1', day)).toEqual([
      expect.objectContaining({
        reference: 'RH-1',
        status: 'CANCELLED',
        playerName: 'Guest',
      }),
    ]);
    expect(
      buildCourtBlocks(
        items,
        [{ id: 'court-1', name: 'Court', status: 'ACTIVE' }],
        day,
        now,
      )[0]?.blocks,
    ).toEqual([]);
  });
});
