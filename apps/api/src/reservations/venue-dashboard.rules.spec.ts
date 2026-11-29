import type { CourtStatus, ReservationStatus } from '@workspace/shared';
import type { LocalDate } from '../court-book/booking-rules';
import {
  buildCourtBlocks,
  buildKpis,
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
