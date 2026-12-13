import type {
  CourtStatus,
  ReservationStatus,
  VenueDashboardBlock,
  VenueDashboardCourt,
  VenueDashboardKpis,
  VenuePulseResponse,
} from '@workspace/shared';
import {
  localParts,
  shiftDate,
  toInstant,
  type LocalDate,
} from '../court-book/booking-rules';
import { isBlockingReservation } from '../court-book/court-book.repository';

const HOUR_MS = 3_600_000;

export type DashboardItem = {
  reservationId: string;
  isVenueHosted?: boolean;
  reference: string;
  status: ReservationStatus;
  courtId: string;
  start: Date;
  end: Date;
  price: string;
  playerName: string | null;
  holdExpiresAt: Date | null;
};

export type DashboardWindow = { start: Date; end: Date };

function dateKey(date: LocalDate): string {
  return `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

function localDateAt(instant: Date, timezone: string): LocalDate {
  const { year, month, day } = localParts(instant, timezone);
  return { year, month, day };
}

function toCentavos(price: string): number {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(price);
  if (!match) throw new Error(`Invalid dashboard price: ${price}`);
  const cents =
    Number(match[2]) * 100 + Number((match[3] ?? '').padEnd(2, '0'));
  return match[1] === '-' ? -cents : cents;
}

function fromCentavos(value: number): string {
  return (value / 100).toFixed(2);
}

function itemLocalDate(item: DashboardItem, timezone: string): string {
  return dateKey(localDateAt(item.start, timezone));
}

function isConfirmedRevenueOn(
  item: DashboardItem,
  date: LocalDate,
  timezone: string,
): boolean {
  return (
    !item.isVenueHosted &&
    item.status === 'CONFIRMED' &&
    itemLocalDate(item, timezone) === dateKey(date)
  );
}

function revenueForDate(
  items: DashboardItem[],
  date: LocalDate,
  timezone: string,
): number {
  return items.reduce(
    (sum, item) =>
      sum +
      (isConfirmedRevenueOn(item, date, timezone) ? toCentavos(item.price) : 0),
    0,
  );
}

export function dayWindow(date: LocalDate, timezone: string): DashboardWindow {
  return {
    start: toInstant(date, 0, timezone),
    end: toInstant(shiftDate(date, 1), 0, timezone),
  };
}

export function isLiveItem(item: DashboardItem, now: Date): boolean {
  return isBlockingReservation(item.status, item.holdExpiresAt, now);
}

export function buildKpis(args: {
  items: DashboardItem[];
  courts: { id: string; status: CourtStatus }[];
  window: { startMinute: number; endMinute: number } | null;
  day: DashboardWindow;
  date: LocalDate;
  timezone: string;
  now: Date;
  pendingSubmittedAt: Date[];
}): VenueDashboardKpis {
  const {
    items,
    courts,
    window,
    day,
    date,
    timezone,
    now,
    pendingSubmittedAt,
  } = args;
  const liveItems = items.filter((item) => isLiveItem(item, now));
  const dayItems = liveItems.filter(
    (item) =>
      item.start.getTime() < day.end.getTime() &&
      item.end.getTime() > day.start.getTime(),
  );
  const reservationStatuses = new Map<string, ReservationStatus>();
  for (const item of dayItems.filter((item) => !item.isVenueHosted))
    reservationStatuses.set(item.reservationId, item.status);

  const currentRevenue = revenueForDate(items, date, timezone);
  const previousRevenue = revenueForDate(items, shiftDate(date, -7), timezone);
  const revenueDeltaPercent =
    previousRevenue === 0
      ? null
      : Math.round(
          ((currentRevenue - previousRevenue) / previousRevenue) * 100,
        );

  let courtHoursOpen = 0;
  let openStart: Date | null = null;
  let openEnd: Date | null = null;
  if (window) {
    const crossesMidnight = window.endMinute <= window.startMinute;
    openStart = toInstant(date, window.startMinute, timezone);
    openEnd = toInstant(
      crossesMidnight ? shiftDate(date, 1) : date,
      window.endMinute,
      timezone,
    );
    const clippedStart = Math.max(openStart.getTime(), day.start.getTime());
    const clippedEnd = Math.min(openEnd.getTime(), day.end.getTime());
    const hours = Math.max(0, (clippedEnd - clippedStart) / HOUR_MS);
    courtHoursOpen =
      hours * courts.filter((court) => court.status === 'ACTIVE').length;
  }

  const courtHoursBooked = liveItems.reduce((sum, item) => {
    if (
      !courts.some(
        (court) => court.id === item.courtId && court.status === 'ACTIVE',
      )
    )
      return sum;
    if (!openStart || !openEnd) return sum;
    const start = Math.max(
      item.start.getTime(),
      openStart.getTime(),
      day.start.getTime(),
    );
    const end = Math.min(
      item.end.getTime(),
      openEnd.getTime(),
      day.end.getTime(),
    );
    return sum + Math.max(0, (end - start) / HOUR_MS);
  }, 0);
  const confirmed = [...reservationStatuses.values()].filter(
    (status) => status === 'CONFIRMED',
  ).length;
  const notYetPaid = [...reservationStatuses.values()].filter(
    (status) => status === 'AWAITING_PAYMENT' || status === 'PAYMENT_SUBMITTED',
  ).length;
  const oldestSubmittedAt = pendingSubmittedAt.length
    ? Math.min(
        ...pendingSubmittedAt.map((submittedAt) => submittedAt.getTime()),
      )
    : null;

  return {
    revenue: fromCentavos(currentRevenue),
    revenueDeltaPercent,
    bookings: { total: reservationStatuses.size, confirmed, notYetPaid },
    courtHoursBooked,
    courtHoursOpen,
    utilization:
      courtHoursOpen === 0 ? null : (courtHoursBooked / courtHoursOpen) * 100,
    paymentsToVerify: {
      count: pendingSubmittedAt.length,
      oldestWaitingMinutes:
        oldestSubmittedAt === null
          ? null
          : Math.max(
              0,
              Math.floor((now.getTime() - oldestSubmittedAt) / 60_000),
            ),
    },
  };
}

export function buildRevenueByDay(
  items: DashboardItem[],
  endDate: LocalDate,
  timezone: string,
  days = 7,
): { date: string; revenue: string }[] {
  return Array.from({ length: days }, (_, index) => {
    const date = shiftDate(endDate, index - days + 1);
    return {
      date: dateKey(date),
      revenue: fromCentavos(revenueForDate(items, date, timezone)),
    };
  });
}

export function buildCourtBlocks(
  items: DashboardItem[],
  courts: { id: string; name: string; status: CourtStatus }[],
  day: DashboardWindow,
  now: Date,
): VenueDashboardCourt[] {
  return courts.map((court) => {
    const blocks: VenueDashboardBlock[] = items
      .filter((item) => item.courtId === court.id && isLiveItem(item, now))
      .filter(
        (item) =>
          item.start.getTime() < day.end.getTime() &&
          item.end.getTime() > day.start.getTime(),
      )
      .sort((a, b) => a.start.getTime() - b.start.getTime())
      .map((item) => ({
        reference: item.reference,
        status: item.status,
        start: item.start.toISOString(),
        end: item.end.toISOString(),
        playerName: item.playerName,
      }));
    return {
      courtId: court.id,
      name: court.name,
      status: court.status,
      blocks,
    };
  });
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Month-to-date revenue against the same elapsed days of last month. Revenue is
 * CONFIRMED bookings by local play date, like the daily KPI. Unconfirmed bookings
 * that still hold a slot this month are totalled separately as "awaiting".
 */
export function buildPulse(args: {
  items: DashboardItem[];
  today: LocalDate;
  timezone: string;
  now: Date;
}): Omit<VenuePulseResponse, 'date' | 'timezone'> {
  const { items, today, timezone, now } = args;
  const confirmedByDate = new Map<string, number>();
  for (const item of items) {
    if (item.status !== 'CONFIRMED') continue;
    const key = itemLocalDate(item, timezone);
    confirmedByDate.set(
      key,
      (confirmedByDate.get(key) ?? 0) + toCentavos(item.price),
    );
  }

  const lastMonth =
    today.month === 1
      ? { year: today.year - 1, month: 12 }
      : { year: today.year, month: today.month - 1 };
  const previousDays = Math.min(
    today.day,
    daysInMonth(lastMonth.year, lastMonth.month),
  );

  let total = 0;
  let previousTotal = 0;
  const daily = Array.from({ length: today.day }, (_, index) => {
    const day = index + 1;
    total +=
      confirmedByDate.get(
        dateKey({ year: today.year, month: today.month, day }),
      ) ?? 0;
    let previousRevenue: string | null = null;
    if (day <= previousDays) {
      previousTotal += confirmedByDate.get(dateKey({ ...lastMonth, day })) ?? 0;
      previousRevenue = fromCentavos(previousTotal);
    }
    return { day, revenue: fromCentavos(total), previousRevenue };
  });

  const monthStart = dateKey({ year: today.year, month: today.month, day: 1 });
  const awaitingReservations = new Set<string>();
  let awaitingValue = 0;
  for (const item of items) {
    if (item.status === 'CONFIRMED' || !isLiveItem(item, now)) continue;
    if (itemLocalDate(item, timezone) < monthStart) continue;
    awaitingReservations.add(item.reservationId);
    awaitingValue += toCentavos(item.price);
  }

  return {
    revenue: fromCentavos(total),
    previousRevenue: fromCentavos(previousTotal),
    deltaPercent:
      previousTotal === 0
        ? null
        : Math.round(((total - previousTotal) / previousTotal) * 1000) / 10,
    elapsedDays: today.day,
    previousElapsedDays: previousDays,
    daily,
    awaiting: {
      count: awaitingReservations.size,
      value: fromCentavos(awaitingValue),
    },
  };
}

/** Historical overlays are kept separate from every occupancy calculation. */
export function buildCancelledBlocks(
  items: DashboardItem[],
  courtId: string,
  day: DashboardWindow,
): VenueDashboardBlock[] {
  return items
    .filter(
      (item) =>
        item.status === 'CANCELLED' &&
        item.courtId === courtId &&
        item.start < day.end &&
        item.end > day.start,
    )
    .sort((a, b) => +a.start - +b.start)
    .map((item) => ({
      reference: item.reference,
      status: item.status,
      start: item.start.toISOString(),
      end: item.end.toISOString(),
      playerName: item.playerName,
    }));
}
