import { Prisma } from '../generated/prisma/client';
import { bookableCourtWhere } from '../courts/court-bookability';
import {
  bookingRulesFromRecord,
  evaluateBookingRules,
  isValidTimeZone,
  localParts,
} from '../court-book/booking-rules';
import { occupiedOverlapWhere } from '../court-book/court-book.repository';
import { priceBooking } from '../court-book/pricing';
import { DEFAULT_OPEN_PLAY_CAPACITY } from '../open-play/open-play.rules';
import {
  ReservationRejected,
  RESERVATION_HOLD_MINUTES,
  MAX_ACTIVE_HOLDS_PER_USER,
  type CreateReservationArgs,
} from './reservation-types';

/** All occupancy writers take these row locks in the same global order. */
export async function lockCourts(
  tx: Prisma.TransactionClient,
  args: { courtIds: string[]; venueId: string; now: Date },
): Promise<void> {
  for (const courtId of [...new Set(args.courtIds)].sort()) {
    const locked = await tx.court.updateMany({
      where: { id: courtId, venueId: args.venueId },
      data: { updatedAt: args.now },
    });
    if (locked.count !== 1)
      throw new ReservationRejected({ kind: 'COURT_NOT_BOOKABLE', courtId });
  }
}

/** The only new reservation occupancy write path: lock, recheck all, insert all. */
export async function lockAndReserveCourts(
  tx: Prisma.TransactionClient,
  args: CreateReservationArgs,
): Promise<string> {
  const { items, now, venueId, owner, reference, openPlay, joinToken } = args;
  // Serialize this user's hold creation across all courts/venues and API instances.
  // User -> sorted courts -> reservation -> bookings; transitions never lock users.
  await tx.user.update({
    where: { id: owner.id },
    data: { updatedAt: new Date() },
    select: { id: true },
  });
  const liveHolds = await tx.reservation.count({
    where: {
      userId: owner.id,
      OR: [
        {
          status: 'AWAITING_PAYMENT',
          holdExpiresAt: { gt: new Date() },
        },
        {
          status: 'PAYMENT_SUBMITTED',
          proofReceiptKey: null,
          proofReferenceNumber: null,
        },
      ],
    },
  });
  if (liveHolds >= MAX_ACTIVE_HOLDS_PER_USER)
    throw new ReservationRejected({ kind: 'TOO_MANY_HOLDS' });
  await lockCourts(tx, { courtIds: items.map((i) => i.courtId), venueId, now });
  const courts = await tx.court.findMany({
    where: {
      id: { in: items.map((i) => i.courtId) },
      venueId,
      ...bookableCourtWhere(),
    },
    select: { id: true },
  });
  const available = new Set(courts.map((c) => c.id));
  for (const item of items)
    if (!available.has(item.courtId))
      throw new ReservationRejected({
        kind: 'COURT_NOT_BOOKABLE',
        courtId: item.courtId,
      });
  const venue = await tx.venue.findUniqueOrThrow({
    where: { id: venueId },
    include: { bookingSettings: { include: { openingHours: true } } },
  });
  if (!isValidTimeZone(venue.timezone))
    throw new ReservationRejected({
      kind: 'COURT_NOT_BOOKABLE',
      courtId: items[0].courtId,
    });
  if (venue.hourlyRate === null || venue.paymentQrKey === null)
    throw new ReservationRejected({ kind: 'VENUE_NOT_READY' });
  const rules = bookingRulesFromRecord(venue.bookingSettings);
  const prices: string[] = [];
  for (const item of items) {
    const start = new Date(item.start);
    const end = new Date(+start + item.durationHours * 3_600_000);
    const code = evaluateBookingRules({
      start,
      durationHours: item.durationHours,
      now,
      timeZone: venue.timezone,
      rules,
    });
    if (code)
      throw new ReservationRejected({
        kind: 'RULE_VIOLATION',
        code,
        courtId: item.courtId,
      });
    if (
      await tx.courtSchedule.count({
        where: occupiedOverlapWhere(item.courtId, start, end, now),
      })
    )
      throw new ReservationRejected({
        kind: 'SLOT_TAKEN',
        courtId: item.courtId,
        start: item.start,
      });
    if (
      await tx.venueClosure.count({
        where: {
          venueId,
          removedAt: null,
          startsAt: { lt: end },
          endsAt: { gt: start },
          OR: [
            { scope: 'VENUE' },
            { scope: 'COURTS', courtIds: { has: item.courtId } },
          ],
        },
      })
    )
      throw new ReservationRejected({
        kind: 'SLOT_TAKEN',
        courtId: item.courtId,
        start: item.start,
      });
    const local = localParts(start, venue.timezone);
    prices.push(
      priceBooking({
        startMinuteOfDay: local.hour * 60 + local.minute,
        durationHours: item.durationHours,
        hourlyRate: venue.hourlyRate.toFixed(2),
        eveningRate: venue.eveningRate?.toFixed(2) ?? null,
        eveningStartsAtMinute: venue.eveningStartsAtMinute,
      }),
    );
  }
  const reservation = await tx.reservation.create({
    data: {
      reference,
      venueId,
      userId: owner.id,
      status: 'AWAITING_PAYMENT',
      total: prices.reduce((sum, p) => sum.plus(p), new Prisma.Decimal(0)),
      holdExpiresAt: new Date(+now + RESERVATION_HOLD_MINUTES * 60_000),
    },
    select: { id: true },
  });
  for (const [index, item] of items.entries()) {
    const start = new Date(item.start);
    const referenceId = `${reference}-${index + 1}`;
    const common = {
      courtId: item.courtId,
      venueId,
      userId: owner.id,
      userEmail: owner.email,
      referenceId,
      reservationId: reservation.id,
      isActive: true,
    };
    await tx.courtSchedule.create({
      data: {
        ...common,
        bookedDate: start,
        dateTimeVacant: new Date(+start + item.durationHours * 3_600_000),
        hoursBooked: item.durationHours,
        isVacant: false,
      },
    });
    await tx.courtBooking.create({
      data: {
        ...common,
        bookDate: start,
        isOpenPlay: !!openPlay,
        totalPrice: prices[index],
        isPaid: false,
        openPlayCapacity: openPlay
          ? (openPlay.capacity ?? DEFAULT_OPEN_PLAY_CAPACITY)
          : null,
        isOpenPlayPublic: openPlay?.isPublic ?? false,
        openPlayJoinToken: joinToken,
        ...(openPlay
          ? { openPlaySeats: { create: { userId: owner.id, isBooker: true } } }
          : {}),
      },
    });
  }
  return reservation.id;
}
