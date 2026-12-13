import type { Prisma } from '../generated/prisma/client';
import { lockCourts } from '../reservations/reserve-in-tx';
import { ReservationRejected } from '../reservations/reservation-types';
import type { CancelOutcome } from './open-play.repository';
import { isInsideCutoff } from './open-play.rules';

/** Throw failures so court/reservation lock writes roll back as well. */
export class OpenPlayCancelRejected extends Error {
  constructor(readonly outcome: Exclude<CancelOutcome, { kind: 'CANCELLED' }>) {
    super(outcome.kind);
  }
}

export async function cancelOpenPlayInTx(
  tx: Prisma.TransactionClient,
  args: { bookingId: string; bookerId: string; now: Date },
): Promise<CancelOutcome> {
  const { bookingId, bookerId, now } = args;
  const scope = await tx.courtBooking.findUnique({
    where: { id: bookingId },
    select: { courtId: true, venueId: true, reservationId: true },
  });
  if (!scope) throw new OpenPlayCancelRejected({ kind: 'NOT_CANCELLABLE' });
  try {
    await lockCourts(tx, {
      courtIds: [scope.courtId],
      venueId: scope.venueId,
      now,
    });
  } catch (error: unknown) {
    if (error instanceof ReservationRejected)
      throw new OpenPlayCancelRejected({ kind: 'NOT_CANCELLABLE' });
    throw error;
  }
  if (scope.reservationId !== null) {
    const reservation = await tx.reservation.findUniqueOrThrow({
      where: { id: scope.reservationId },
      select: { status: true },
    });
    if (
      reservation.status === 'PAYMENT_SUBMITTED' ||
      reservation.status === 'CONFIRMED'
    )
      throw new OpenPlayCancelRejected({ kind: 'CONTACT_VENUE' });
    if (reservation.status !== 'AWAITING_PAYMENT')
      throw new OpenPlayCancelRejected({ kind: 'NOT_CANCELLABLE' });
    // Court -> reservation -> booking, identical order to staff reject.
    const changed = await tx.reservation.updateMany({
      where: { id: scope.reservationId, status: 'AWAITING_PAYMENT' },
      data: { status: 'CANCELLED', holdExpiresAt: null },
    });
    if (changed.count !== 1)
      throw new OpenPlayCancelRejected({ kind: 'NOT_CANCELLABLE' });
  }
  const locked = await tx.courtBooking.updateMany({
    where: {
      id: bookingId,
      isOpenPlay: true,
      isActive: true,
      openPlayCancelledAt: null,
      userId: bookerId,
      bookDate: { gt: now },
    },
    data: { updatedAt: now },
  });
  if (locked.count !== 1)
    throw new OpenPlayCancelRejected({ kind: 'NOT_CANCELLABLE' });
  const booking = await tx.courtBooking.findUniqueOrThrow({
    where: { id: bookingId },
    select: { bookDate: true, courtId: true, referenceId: true },
  });
  if (
    isInsideCutoff(booking.bookDate, now) &&
    (await tx.openPlaySeat.count({ where: { bookingId, isBooker: false } })) > 0
  )
    throw new OpenPlayCancelRejected({ kind: 'OTHER_PLAYERS' });
  await tx.courtBooking.update({
    where: { id: bookingId },
    data: { isActive: false, openPlayCancelledAt: now },
  });
  await tx.courtSchedule.updateMany({
    where: { referenceId: booking.referenceId, courtId: booking.courtId },
    data: { isActive: false, isVacant: true },
  });
  return { kind: 'CANCELLED' };
}
