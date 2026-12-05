import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';
import { lockCourts } from '../reservations/reserve-in-tx';
import { blockingScheduleWhere } from '../court-book/court-book.repository';

@Injectable()
export class VenueClosuresRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findVenue(venueId: string) {
    return this.prisma.db.venue.findUnique({
      where: { id: venueId },
      select: {
        id: true,
        tenantId: true,
        name: true,
        timezone: true,
        courts: { select: { id: true, name: true } },
      },
    });
  }

  async list(venueId: string, start: Date, end: Date) {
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

  transaction<T>(
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.db.$transaction(work, INTERACTIVE_TX_OPTIONS);
  }

  lockCourts(
    tx: Prisma.TransactionClient,
    input: Parameters<typeof lockCourts>[1],
  ) {
    return lockCourts(tx, input);
  }

  async findClosure(tx: Prisma.TransactionClient, venueId: string, id: string) {
    return tx.venueClosure.findFirst({
      where: { id, venueId, removedAt: null },
    });
  }

  async create(
    tx: Prisma.TransactionClient,
    data: Prisma.VenueClosureUncheckedCreateInput,
  ) {
    return tx.venueClosure.create({ data });
  }

  async update(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.VenueClosureUncheckedUpdateInput,
  ) {
    return tx.venueClosure.update({ where: { id }, data });
  }

  async findBlockingBookings(
    tx: Prisma.TransactionClient,
    venueId: string,
    courtIds: string[],
    startsAt: Date,
    endsAt: Date,
    now: Date,
  ) {
    return tx.courtSchedule.findMany({
      where: {
        venueId,
        courtId: { in: courtIds },
        bookedDate: { lt: endsAt },
        dateTimeVacant: { gt: startsAt },
        ...blockingScheduleWhere(now),
      },
      select: {
        referenceId: true,
        reservation: { select: { reference: true } },
      },
    });
  }
}
