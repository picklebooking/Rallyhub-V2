import { Prisma } from '../generated/prisma/client';

export const EQUIPMENT_NAME_MAX = 80;
export const EQUIPMENT_DESCRIPTION_MAX = 280;
export const EQUIPMENT_QUANTITY_MAX = 10_000;
/** Fits Decimal(10,2): up to 8 integer digits and 2 decimals. */
export const EQUIPMENT_PRICE_PATTERN = /^\d{1,8}(\.\d{1,2})?$/;
/** Distinct items one reservation may rent. */
export const MAX_EQUIPMENT_LINES = 20;
/** Widest window the public stock query accepts. */
export const MAX_PUBLIC_WINDOW_MS = 7 * 24 * 3_600_000;

/** Collapses inner whitespace and trims, so "  Pro   Paddle " saves as "Pro Paddle". */
export function normalizeEquipmentName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** Case-insensitive uniqueness key among a venue's live items. */
export function equipmentNameKey(name: string): string {
  return normalizeEquipmentName(name).toLocaleLowerCase('en-US');
}

/** Earliest start to latest end across a reservation's court items. */
export function reservationWindow(
  items: readonly { start: string | Date; durationHours: number }[],
): { startsAt: Date; endsAt: Date } {
  if (!items.length) throw new Error('A reservation window needs items');
  const starts = items.map((item) => +new Date(item.start));
  const ends = items.map(
    (item, index) => starts[index] + item.durationHours * 3_600_000,
  );
  return {
    startsAt: new Date(Math.min(...starts)),
    endsAt: new Date(Math.max(...ends)),
  };
}

export function lineSubtotal(
  unitPrice: Prisma.Decimal | string,
  quantity: number,
): Prisma.Decimal {
  return new Prisma.Decimal(unitPrice).times(quantity);
}

/**
 * Reservations whose equipment units still count against stock. Mirrors
 * `blockingScheduleWhere`: expired, cancelled and rejected holds release units.
 */
export function holdingReservationWhere(
  now: Date,
): Prisma.ReservationWhereInput {
  return {
    OR: [
      { status: { in: ['PAYMENT_SUBMITTED', 'CONFIRMED'] } },
      { status: 'AWAITING_PAYMENT', holdExpiresAt: { gt: now } },
    ],
  };
}

export type HeldInterval = {
  startsAt: Date;
  endsAt: Date;
  quantity: number;
};

/**
 * Most units in use at any single instant of [startsAt, endsAt). Rentals are
 * half-open, so one ending at 11:00 and another starting at 11:00 never
 * overlap. Summing every overlapping rental would overcount back-to-back
 * rentals; stock is only exceeded when concurrent use is.
 */
export function peakConcurrentUnits(
  intervals: readonly HeldInterval[],
  startsAt: Date,
  endsAt: Date,
): number {
  const windowStart = +startsAt;
  const windowEnd = +endsAt;
  const events: { at: number; delta: number }[] = [];
  for (const interval of intervals) {
    const from = Math.max(+interval.startsAt, windowStart);
    const to = Math.min(+interval.endsAt, windowEnd);
    if (from >= to || interval.quantity <= 0) continue;
    events.push({ at: from, delta: interval.quantity });
    events.push({ at: to, delta: -interval.quantity });
  }
  // Releases sort before takes at the same instant (half-open intervals).
  events.sort((a, b) => a.at - b.at || a.delta - b.delta);
  let current = 0;
  let peak = 0;
  for (const event of events) {
    current += event.delta;
    peak = Math.max(peak, current);
  }
  return peak;
}
