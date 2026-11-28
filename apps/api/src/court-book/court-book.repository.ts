import type { Prisma } from '../generated/prisma/client';

/** Only non-vacant legacy schedules and live reservations occupy a court. */
export function blockingScheduleWhere(
  now: Date,
): Prisma.CourtScheduleWhereInput {
  return {
    isVacant: false,
    OR: [
      { reservationId: null },
      {
        reservation: {
          is: { status: { in: ['PAYMENT_SUBMITTED', 'CONFIRMED'] } },
        },
      },
      {
        reservation: {
          is: { status: 'AWAITING_PAYMENT', holdExpiresAt: { gt: now } },
        },
      },
    ],
  };
}

export function occupiedOverlapWhere(
  courtId: string,
  start: Date,
  end: Date,
  now: Date,
): Prisma.CourtScheduleWhereInput {
  return {
    courtId,
    bookedDate: { lt: end },
    dateTimeVacant: { gt: start },
    ...blockingScheduleWhere(now),
  };
}
