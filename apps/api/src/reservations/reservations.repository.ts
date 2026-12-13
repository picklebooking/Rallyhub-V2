import { ActivityLogService } from '../activity-log/activity-log.service';
import type {
  ActivityActor,
  ActivityEntryInput,
  AuditBuilder,
} from '../activity-log/activity-log.types';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  INTERACTIVE_TX_OPTIONS,
  isRetryableTransactionError,
} from '../prisma/interactive-transaction';
import { lockAndReserveCourts, lockAndReserveManual } from './reserve-in-tx';
import {
  ReservationRejected,
  type CreateReservationArgs,
  type CreateManualArgs,
  type CreateReservationOutcome,
} from './reservation-types';
import { blockingScheduleWhere } from '../court-book/court-book.repository';

const DASHBOARD_VENUE_SELECT = {
  id: true,
  tenantId: true,
  timezone: true,
  courts: {
    select: { id: true, name: true, status: true },
    orderBy: { name: 'asc' },
  },
  bookingSettings: {
    select: {
      openingHours: {
        select: { weekday: true, opensAtMinute: true, closesAtMinute: true },
      },
    },
  },
} satisfies Prisma.VenueSelect;

const DASHBOARD_SCHEDULE_SELECT = {
  courtId: true,
  bookedDate: true,
  dateTimeVacant: true,
  referenceId: true,
  reservation: {
    select: {
      id: true,
      reference: true,
      status: true,
      holdExpiresAt: true,
      guestName: true,
      user: { select: { name: true } },
      bookings: {
        select: {
          courtId: true,
          referenceId: true,
          totalPrice: true,
          isVenueHosted: true,
        },
      },
    },
  },
} satisfies Prisma.CourtScheduleSelect;

export type DashboardVenueRecord = Prisma.VenueGetPayload<{
  select: typeof DASHBOARD_VENUE_SELECT;
}>;
export type DashboardScheduleRecord = Prisma.CourtScheduleGetPayload<{
  select: typeof DASHBOARD_SCHEDULE_SELECT;
}>;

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
  user: { select: { id: true, email: true, name: true } },
  bookings: {
    include: { court: { select: { name: true } } },
    orderBy: { referenceId: 'asc' },
  },
  schedules: true,
  equipment: { orderBy: [{ nameSnapshot: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.ReservationInclude;
export type ReservationRecord = Prisma.ReservationGetPayload<{
  include: typeof RESERVATION_INCLUDE;
}>;

@Injectable()
export class ReservationsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}

  listClosures(venueId: string, start: Date, end: Date) {
    return this.prisma.db.venueClosure.findMany({
      where: {
        venueId,
        removedAt: null,
        startsAt: { lt: end },
        endsAt: { gt: start },
      },
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    });
  }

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

  async createManual(
    args: CreateManualArgs,
    audit: AuditBuilder<{ reservationId: string; record: ReservationRecord }>,
    actor: ActivityActor,
  ): Promise<CreateReservationOutcome> {
    let auditFailed = false;
    try {
      const reservationId = await this.prisma.db.$transaction(async (tx) => {
        const reservationId = await lockAndReserveManual(tx, args);
        const record = await tx.reservation.findUniqueOrThrow({
          where: { id: reservationId },
          include: RESERVATION_INCLUDE,
        });
        try {
          await this.activity.record(
            tx,
            actor,
            audit({ reservationId, record }),
          );
        } catch (error) {
          auditFailed = true;
          throw error;
        }
        return reservationId;
      }, INTERACTIVE_TX_OPTIONS);
      return { kind: 'CREATED', reservationId };
    } catch (error: unknown) {
      if (auditFailed && !isRetryableTransactionError(error)) throw error;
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

  recordRead(actor: ActivityActor, entry: ActivityEntryInput): Promise<void> {
    return this.prisma.db.$transaction(
      (tx) => this.activity.record(tx, actor, entry),
      INTERACTIVE_TX_OPTIONS,
    );
  }

  findByReference(reference: string): Promise<ReservationRecord | null> {
    return this.prisma.db.reservation.findUnique({
      where: { reference },
      include: RESERVATION_INCLUDE,
    });
  }

  findVenue(venueId: string): Promise<{
    id: string;
    tenantId: string;
    timezone: string;
    slug: string;
    name: string;
  } | null> {
    return this.prisma.db.venue.findUnique({
      where: { id: venueId },
      select: {
        id: true,
        tenantId: true,
        timezone: true,
        slug: true,
        name: true,
      },
    });
  }

  findDashboardVenue(venueId: string): Promise<DashboardVenueRecord | null> {
    return this.prisma.db.venue.findUnique({
      where: { id: venueId },
      select: DASHBOARD_VENUE_SELECT,
    });
  }

  listDashboardSchedules(
    venueId: string,
    start: Date,
    end: Date,
    now: Date,
  ): Promise<DashboardScheduleRecord[]> {
    return this.prisma.db.courtSchedule.findMany({
      where: {
        venueId,
        bookedDate: { lt: end },
        dateTimeVacant: { gt: start },
        ...blockingScheduleWhere(now),
      },
      select: DASHBOARD_SCHEDULE_SELECT,
      orderBy: [{ bookedDate: 'asc' }, { courtId: 'asc' }],
    });
  }

  listCancelledSchedules(
    venueId: string,
    start: Date,
    end: Date,
  ): Promise<DashboardScheduleRecord[]> {
    return this.prisma.db.courtSchedule.findMany({
      where: {
        venueId,
        bookedDate: { lt: end },
        dateTimeVacant: { gt: start },
        reservation: { is: { status: 'CANCELLED' } },
      },
      select: DASHBOARD_SCHEDULE_SELECT,
      orderBy: [{ bookedDate: 'asc' }, { courtId: 'asc' }],
    });
  }

  async listPaymentSubmittedAt(venueId: string): Promise<Date[]> {
    const reservations = await this.prisma.db.reservation.findMany({
      where: { venueId, status: 'PAYMENT_SUBMITTED' },
      select: { submittedAt: true, createdAt: true },
    });
    return reservations.map(
      (reservation) => reservation.submittedAt ?? reservation.createdAt,
    );
  }

  list(
    venueId: string,
    filters: ReservationListFilters,
  ): Promise<
    (ReservationRecord & {
      user: { id: string; email: string; name: string } | null;
    })[]
  > {
    return this.prisma.db.reservation.findMany({
      where: reservationListWhere(venueId, filters),
      include: {
        ...RESERVATION_INCLUDE,
        user: { select: { id: true, email: true, name: true } },
      },
    });
  }

  /** Aggregate item dates before limiting, so the cap follows list order. */
  async listExport(
    venueId: string,
    filters: ReservationListFilters,
    limit: number,
  ): Promise<ReservationRecord[]> {
    const groups = await this.prisma.db.courtBooking.groupBy({
      by: ['reservationId'],
      where: { reservation: { is: reservationListWhere(venueId, filters) } },
      _min: { bookDate: true },
      orderBy: [{ _min: { bookDate: 'desc' } }, { reservationId: 'asc' }],
      take: limit,
    });
    const ids = groups.flatMap((group) =>
      group.reservationId ? [group.reservationId] : [],
    );
    const rows = await this.prisma.db.reservation.findMany({
      where: { venueId, id: { in: ids } },
      include: RESERVATION_INCLUDE,
      take: limit,
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [row] : [];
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

type ReservationListFilters = {
  status?: import('@workspace/shared').ReservationStatus;
  from?: Date;
  toExclusive?: Date;
  query?: string;
  courtId?: string;
  completed?: boolean;
  now?: Date;
};

function reservationListWhere(
  venueId: string,
  filters: ReservationListFilters,
): Prisma.ReservationWhereInput {
  const query = filters.query?.trim();
  return {
    venueId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.completed
      ? {
          status: 'CONFIRMED',
          schedules: {
            some: {},
            none: { dateTimeVacant: { gt: filters.now ?? new Date() } },
          },
        }
      : {}),
    ...(filters.courtId || filters.from || filters.toExclusive
      ? {
          bookings: {
            some: {
              ...(filters.courtId ? { courtId: filters.courtId } : {}),
              ...(filters.from || filters.toExclusive
                ? {
                    bookDate: {
                      ...(filters.from ? { gte: filters.from } : {}),
                      ...(filters.toExclusive
                        ? { lt: filters.toExclusive }
                        : {}),
                    },
                  }
                : {}),
            },
          },
        }
      : {}),
    ...(query
      ? {
          OR: [
            { guestName: { contains: query, mode: 'insensitive' } },
            { guestPhone: { contains: query, mode: 'insensitive' } },
            {
              reference: {
                contains: query,
                mode: 'insensitive',
              },
            },
            {
              user: {
                is: {
                  name: { contains: query, mode: 'insensitive' },
                },
              },
            },
            {
              user: {
                is: {
                  email: { contains: query, mode: 'insensitive' },
                },
              },
            },
            {
              bookings: {
                some: {
                  userEmail: { contains: query, mode: 'insensitive' },
                },
              },
            },
          ],
        }
      : {}),
  };
}
