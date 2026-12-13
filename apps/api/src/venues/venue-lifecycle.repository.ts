import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import type { VenueCloseCheck } from '@workspace/shared';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';
import { lockCourts } from '../reservations/reserve-in-tx';
import { blockingScheduleWhere } from '../court-book/court-book.repository';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type { ActivityActor } from '../activity-log/activity-log.types';
import { venueSubject } from './venue-activity';
class CourtSetChanged extends Error {}
@Injectable()
export class VenueLifecycleRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}
  findVenue(id: string) {
    return this.prisma.db.venue.findUnique({ where: { id } });
  }
  async withVenueLocked<T>(
    venueId: string,
    tenantId: string,
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.prisma.db.$transaction(async (tx) => {
          const readCourts = () =>
            tx.court.findMany({
              where: { venueId, venue: { tenantId } },
              select: { id: true },
              orderBy: { id: 'asc' },
            });
          const courts = await readCourts();
          await lockCourts(tx, {
            courtIds: courts.map((c) => c.id),
            venueId,
            now: new Date(),
          });
          const locked = await tx.tenant.updateMany({
            where: { id: tenantId },
            data: { updatedAt: new Date() },
          });
          if (!locked.count) throw new NotFoundException('Venue not found');
          const current = await readCourts();
          if (
            current.map((c) => c.id).join(',') !==
            courts.map((c) => c.id).join(',')
          )
            throw new CourtSetChanged();
          return work(tx);
        }, INTERACTIVE_TX_OPTIONS);
      } catch (error) {
        if (!(error instanceof CourtSetChanged)) throw error;
      }
    }
    throw new ConflictException('Venue courts changed. Please try again.');
  }
  private async blockers(
    tx: Prisma.TransactionClient,
    venueId: string,
    paused: boolean,
  ): Promise<VenueCloseCheck> {
    const now = new Date();
    const rows = await tx.courtSchedule.findMany({
      where: {
        venueId,
        ...blockingScheduleWhere(now),
        dateTimeVacant: { gt: now },
      },
      select: {
        id: true,
        reservationId: true,
        reservation: { select: { status: true } },
      },
    });
    const upcoming = new Set<string>();
    const holds = new Set<string>();
    const review = new Set<string>();
    for (const row of rows) {
      const key = row.reservationId ?? row.id;
      if (!row.reservation || row.reservation.status === 'CONFIRMED')
        upcoming.add(key);
      else if (row.reservation.status === 'AWAITING_PAYMENT') holds.add(key);
      else if (row.reservation.status === 'PAYMENT_SUBMITTED') review.add(key);
    }
    // Submitted payments block even if their booking is already in the past.
    const pending = await tx.reservation.findMany({
      where: { venueId, status: 'PAYMENT_SUBMITTED' },
      select: { id: true },
    });
    for (const row of pending) review.add(row.id);
    const liveHolds = await tx.reservation.findMany({
      where: {
        venueId,
        status: 'AWAITING_PAYMENT',
        holdExpiresAt: { gt: now },
      },
      select: { id: true },
    });
    for (const row of liveHolds) holds.add(row.id);
    return {
      paused,
      upcoming: upcoming.size,
      holds: holds.size,
      awaitingReview: review.size,
      canClose: paused && !upcoming.size && !holds.size && !review.size,
    };
  }
  async check(venueId: string, tenantId: string): Promise<VenueCloseCheck> {
    return this.withVenueLocked(venueId, tenantId, async (tx) => {
      const venue = await tx.venue.findFirstOrThrow({
        where: { id: venueId, tenantId },
      });
      const result = await this.blockers(
        tx,
        venueId,
        venue.bookingsPausedAt !== null,
      );
      return {
        ...result,
        canClose: venue.status === 'ACTIVE' && result.canClose,
      };
    });
  }
  async change(
    venueId: string,
    tenantId: string,
    action: 'pause' | 'resume' | 'close',
    actor: ActivityActor,
    confirmName?: string,
  ): Promise<void> {
    await this.withVenueLocked(venueId, tenantId, async (tx) => {
      const venue = await tx.venue.findFirstOrThrow({
        where: { id: venueId, tenantId },
      });
      // Recheck authority under the same tenant lock used for role changes.
      const user = actor.userId
        ? await tx.user.findUnique({
            where: { id: actor.userId },
            select: { isPlatformAdmin: true },
          })
        : null;
      const owner = await tx.tenantMember.findFirst({
        where: {
          tenantId,
          userId: actor.userId ?? '',
          venueId: null,
          role: 'OWNER',
          isActive: true,
        },
      });
      if (!user?.isPlatformAdmin && !owner)
        throw new ConflictException(
          'Owner access changed. Refresh and try again.',
        );
      if (venue.status !== 'ACTIVE')
        throw new ConflictException('Venue must be active.');
      if (action === 'close') {
        if (confirmName !== venue.name)
          throw new BadRequestException('Enter the exact venue name.');
        if (
          !(await this.blockers(tx, venueId, venue.bookingsPausedAt !== null))
            .canClose
        )
          throw new ConflictException(
            'Pause the venue and resolve outstanding bookings and payments first.',
          );
      }
      const pausedAt =
        action === 'resume' ? null : (venue.bookingsPausedAt ?? new Date());
      if (
        action !== 'close' &&
        (venue.bookingsPausedAt !== null) === (action === 'pause')
      )
        return;
      await tx.venue.update({
        where: { id: venueId, tenantId },
        data:
          action === 'close'
            ? { status: 'INACTIVE' }
            : { bookingsPausedAt: pausedAt },
      });
      if (action === 'close')
        await tx.teamInvite.updateMany({
          where: { tenantId, venueId, acceptedAt: null, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      await this.activity.record(tx, actor, {
        ...venueSubject(venue),
        action:
          action === 'close'
            ? 'VENUE_CLOSED'
            : action === 'pause'
              ? 'VENUE_PAUSED'
              : 'VENUE_RESUMED',
        summary: `Venue ${action === 'close' ? 'closed' : action === 'pause' ? 'paused' : 'resumed'}`,
        before: {
          status: venue.status,
          bookingsPausedAt: venue.bookingsPausedAt?.toISOString() ?? null,
        },
        after: {
          status: action === 'close' ? 'INACTIVE' : venue.status,
          bookingsPausedAt: pausedAt?.toISOString() ?? null,
        },
      });
    });
  }
}
