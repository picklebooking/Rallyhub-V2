import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  INTERACTIVE_TX_OPTIONS,
  isRetryableTransactionError,
} from '../prisma/interactive-transaction';
import { lockAndReserveCourts } from './reserve-in-tx';
import {
  ReservationRejected,
  type CreateReservationArgs,
  type CreateReservationOutcome,
} from './reservation-types';

export const RESERVATION_INCLUDE = {
  venue: {
    select: {
      id: true,
      tenantId: true,
      slug: true,
      timezone: true,
      name: true,
      phone: true,
      email: true,
      paymentQrKey: true,
    },
  },
  bookings: {
    include: { court: { select: { name: true } } },
    orderBy: { referenceId: 'asc' },
  },
  schedules: true,
} satisfies Prisma.ReservationInclude;
export type ReservationRecord = Prisma.ReservationGetPayload<{
  include: typeof RESERVATION_INCLUDE;
}>;

@Injectable()
export class ReservationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createWithBookings(
    args: CreateReservationArgs,
  ): Promise<CreateReservationOutcome> {
    try {
      const reservationId = await this.prisma.db.$transaction(
        (tx) => lockAndReserveCourts(tx, args),
        INTERACTIVE_TX_OPTIONS,
      );
      return { kind: 'CREATED', reservationId };
    } catch (error: unknown) {
      if (error instanceof ReservationRejected) return error.outcome;
      if (
        isRetryableTransactionError(error) ||
        (error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002')
      )
        return { kind: 'BUSY' };
      throw error;
    }
  }

  findByReference(reference: string): Promise<ReservationRecord | null> {
    return this.prisma.db.reservation.findUnique({
      where: { reference },
      include: RESERVATION_INCLUDE,
    });
  }

  findVenue(venueId: string): Promise<{ id: string; tenantId: string } | null> {
    return this.prisma.db.venue.findUnique({
      where: { id: venueId },
      select: { id: true, tenantId: true },
    });
  }

  list(
    venueId: string,
    status?: import('@workspace/shared').ReservationStatus,
  ): Promise<
    (ReservationRecord & {
      user: { id: string; email: string; name: string } | null;
    })[]
  > {
    return this.prisma.db.reservation.findMany({
      where: { venueId, ...(status ? { status } : {}) },
      include: {
        ...RESERVATION_INCLUDE,
        user: { select: { id: true, email: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(id: string): Promise<ReservationRecord> {
    return this.prisma.db.reservation.findUniqueOrThrow({
      where: { id },
      include: RESERVATION_INCLUDE,
    });
  }

  listMineLive(userId: string, now: Date): Promise<ReservationRecord[]> {
    return this.prisma.db.reservation.findMany({
      where: {
        userId,
        OR: [
          { status: 'AWAITING_PAYMENT', holdExpiresAt: { gt: now } },
          { status: 'PAYMENT_SUBMITTED' },
          {
            status: 'CONFIRMED',
            schedules: { some: { dateTimeVacant: { gt: now } } },
          },
        ],
      },
      include: RESERVATION_INCLUDE,
      // Bound reads even when many proof-submitted bookings await staff review.
      // The accepted trade-off is that older live rows may fall outside this set.
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 50,
    });
  }
}
