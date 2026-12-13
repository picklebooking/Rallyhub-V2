import { Prisma } from '../generated/prisma/client';
import { bookableCourtWhere } from '../courts/court-bookability';
import {
  bookingRulesFromRecord,
  evaluateBookingRules,
  isValidTimeZone,
  localParts,
  type BookingRules,
} from '../court-book/booking-rules';
import { occupiedOverlapWhere } from '../court-book/court-book.repository';
import { courtRates, priceBooking } from '../court-book/pricing';
import { DEFAULT_OPEN_PLAY_CAPACITY } from '../open-play/open-play.rules';
import { lockAndPriceEquipment } from '../equipment/equipment-stock';
import { reservationWindow } from '../equipment/equipment.rules';
import {
  ReservationRejected,
  RESERVATION_HOLD_MINUTES,
  MAX_ACTIVE_HOLDS_PER_USER,
  type CreateReservationArgs,
  type CreateManualArgs,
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
  // Lock order everywhere: user -> sorted courts -> sorted equipment.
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
  if (venue.bookingsPausedAt !== null)
    throw new ReservationRejected({ kind: 'BOOKINGS_PAUSED' });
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
    prices.push(
      await checkSlotAndPrice(tx, {
        venue,
        courtId: item.courtId,
        start,
        durationHours: item.durationHours,
        now,
        rules,
        startInput: item.start,
      }),
    );
  }
  const window = reservationWindow(items);
  const equipment = await lockAndPriceEquipment(tx, {
    venue,
    requests: args.equipment ?? [],
    startsAt: window.startsAt,
    endsAt: window.endsAt,
    now,
  });
  const reservation = await tx.reservation.create({
    data: {
      reference,
      venueId,
      userId: owner.id,
      status: 'AWAITING_PAYMENT',
      total: prices
        .reduce((sum, p) => sum.plus(p), new Prisma.Decimal(0))
        .plus(equipment.subtotal),
      holdExpiresAt: new Date(+now + RESERVATION_HOLD_MINUTES * 60_000),
      ...(equipment.lines.length
        ? {
            equipment: {
              createMany: {
                data: equipment.lines.map((line) => ({
                  ...line,
                  startsAt: window.startsAt,
                  endsAt: window.endsAt,
                })),
              },
            },
          }
        : {}),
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

type VenueForPricing = Prisma.VenueGetPayload<{
  include: { bookingSettings: { include: { openingHours: true } } };
}>;

export async function checkSlotAndPrice(
  tx: Prisma.TransactionClient,
  args: {
    venue: VenueForPricing;
    courtId: string;
    start: Date;
    durationHours: number;
    now: Date;
    rules: BookingRules;
    skipLeadRules?: boolean;
    skipPricing?: boolean;
    alignment?: 'ONLINE' | 'STAFF';
    startInput?: string;
  },
): Promise<string> {
  const { venue, courtId, start, durationHours, now, rules, skipLeadRules } =
    args;
  const end = new Date(+start + durationHours * 3_600_000);
  const code = evaluateBookingRules(
    {
      start,
      durationHours: durationHours,
      now,
      timeZone: venue.timezone,
      rules,
    },
    { skipLeadRules, alignment: args.alignment ?? 'ONLINE' },
  );
  if (code)
    throw new ReservationRejected({
      kind: 'RULE_VIOLATION',
      code,
      courtId: courtId,
    });
  if (
    await tx.courtSchedule.count({
      where: occupiedOverlapWhere(courtId, start, end, now),
    })
  )
    throw new ReservationRejected({
      kind: 'SLOT_TAKEN',
      courtId: courtId,
      start: args.startInput ?? start.toISOString(),
    });
  if (
    await tx.venueClosure.count({
      where: {
        venueId: venue.id,
        removedAt: null,
        startsAt: { lt: end },
        endsAt: { gt: start },
        OR: [
          { scope: 'VENUE' },
          { scope: 'COURTS', courtIds: { has: courtId } },
        ],
      },
    })
  )
    throw new ReservationRejected({
      kind: 'SLOT_TAKEN',
      courtId: courtId,
      start: args.startInput ?? start.toISOString(),
    });
  const local = localParts(start, venue.timezone);
  if (args.skipPricing) return '0.00';
  const court = await tx.court.findFirst({
    where: { id: courtId, venueId: venue.id },
    select: { isPremium: true, hourlyRate: true, eveningRate: true },
  });
  return priceBooking({
    startMinuteOfDay: local.hour * 60 + local.minute,
    durationHours: durationHours,
    ...courtRates(
      {
        hourlyRate: venue.hourlyRate!.toFixed(2),
        eveningRate: venue.eveningRate?.toFixed(2) ?? null,
        eveningStartsAtMinute: venue.eveningStartsAtMinute,
      },
      court,
    ),
  });
}

export async function lockAndReserveManual(
  tx: Prisma.TransactionClient,
  args: CreateManualArgs,
): Promise<string> {
  await lockCourts(tx, {
    venueId: args.venueId,
    courtIds: [args.courtId],
    now: args.now,
  });
  const now = new Date();
  const court = await tx.court.findFirst({
    where: { id: args.courtId, venueId: args.venueId, ...bookableCourtWhere() },
    select: { id: true },
  });
  if (!court)
    throw new ReservationRejected({
      kind: 'COURT_NOT_BOOKABLE',
      courtId: args.courtId,
    });
  const venue = await tx.venue.findUniqueOrThrow({
    where: { id: args.venueId },
    include: { bookingSettings: { include: { openingHours: true } } },
  });
  if (!isValidTimeZone(venue.timezone))
    throw new ReservationRejected({
      kind: 'COURT_NOT_BOOKABLE',
      courtId: args.courtId,
    });
  if (venue.hourlyRate === null)
    throw new ReservationRejected({ kind: 'VENUE_NOT_READY' });
  const start = new Date(args.start);
  const total = await checkSlotAndPrice(tx, {
    venue,
    courtId: args.courtId,
    start,
    durationHours: args.durationHours,
    now,
    rules: bookingRulesFromRecord(venue.bookingSettings),
    skipLeadRules: true,
    alignment: 'STAFF',
    startInput: args.start,
  });
  const reservation = await tx.reservation.create({
    data: {
      reference: args.reference,
      venueId: args.venueId,
      userId: null,
      source: 'MANUAL',
      guestName: args.guestName,
      guestPhone: args.guestPhone,
      status: 'CONFIRMED',
      confirmedAt: now,
      resolvedById: args.actorId,
      holdExpiresAt: null,
      total,
    },
    select: { id: true },
  });
  const common = {
    reservationId: reservation.id,
    venueId: args.venueId,
    courtId: args.courtId,
    userId: null,
    userEmail: null,
    referenceId: `${args.reference}-1`,
    isActive: true,
  };
  await tx.courtSchedule.create({
    data: {
      ...common,
      bookedDate: start,
      dateTimeVacant: new Date(+start + args.durationHours * 3600000),
      hoursBooked: args.durationHours,
      isVacant: false,
    },
  });
  await tx.courtBooking.create({
    data: {
      ...common,
      bookDate: start,
      isOpenPlay: false,
      totalPrice: total,
      isPaid: args.paidAtCounter,
    },
  });
  return reservation.id;
}
