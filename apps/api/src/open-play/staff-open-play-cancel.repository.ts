import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  INTERACTIVE_TX_OPTIONS,
  isRetryableTransactionError,
} from '../prisma/interactive-transaction';
import { lockCourts } from '../reservations/reserve-in-tx';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type { ActivityActor } from '../activity-log/activity-log.types';
export type CancelledGameMail = {
  emails: string[];
  venueName: string;
  courtName: string;
  startsAt: string;
  timezone: string;
};
@Injectable()
export class StaffOpenPlayCancelRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}
  async cancel(
    venueId: string,
    tenantId: string,
    bookingId: string,
    actor: ActivityActor,
  ): Promise<CancelledGameMail> {
    try {
      return await this.prisma.db.$transaction(async (tx) => {
        const scope = {
          id: bookingId,
          venueId,
          court: { venue: { tenantId } },
        };
        const initial = await tx.courtBooking.findFirst({ where: scope });
        if (!initial) throw new NotFoundException('Game not found');
        await lockCourts(tx, {
          venueId,
          courtIds: [initial.courtId],
          now: new Date(),
        });
        if (initial.reservationId)
          await tx.reservation.updateMany({
            where: { id: initial.reservationId, venueId },
            data: { updatedAt: new Date() },
          });
        const now = new Date();
        const locked = await tx.courtBooking.updateMany({
          where: {
            id: bookingId,
            venueId,
            isOpenPlay: true,
            isActive: true,
            openPlayCancelledAt: null,
            bookDate: { gt: now },
          },
          data: { updatedAt: now },
        });
        if (locked.count !== 1)
          throw new ConflictException(
            'Game has started or was already cancelled.',
          );
        const booking = await tx.courtBooking.findFirst({
          where: scope,
          include: { court: { select: { name: true } } },
        });
        if (
          !booking ||
          booking.openPlayCancelledAt ||
          !booking.isActive ||
          !booking.isOpenPlay ||
          booking.bookDate <= new Date()
        )
          throw new ConflictException(
            'Game has started or was already cancelled.',
          );
        const venue = await tx.venue.findFirstOrThrow({
          where: { id: venueId, tenantId },
        });
        const seats = await tx.openPlaySeat.findMany({
          where: { bookingId },
          select: { user: { select: { email: true } } },
        });
        const emails = [...new Set(seats.map((seat) => seat.user.email))];
        await tx.courtBooking.updateMany({
          where: { id: bookingId, venueId },
          data: {
            openPlayCancelledAt: now,
            openPlayJoinToken: null,
            isOpenPlayPublic: false,
            ...(booking.isVenueHosted ? { isActive: false } : {}),
          },
        });
        await tx.openPlaySeat.deleteMany({ where: { bookingId } });
        if (booking.isVenueHosted) {
          if (!booking.reservationId)
            throw new ConflictException('Hosted game has no reservation.');
          await tx.reservation.updateMany({
            where: { id: booking.reservationId, venueId },
            data: { status: 'CANCELLED', holdExpiresAt: null },
          });
          await tx.courtSchedule.updateMany({
            where: {
              venueId,
              reservationId: booking.reservationId,
              courtId: booking.courtId,
            },
            data: { isVacant: true, isActive: false },
          });
        }
        await this.activity.record(tx, actor, {
          tenantId,
          venueId,
          action: 'OPEN_PLAY_CANCELLED',
          entityType: 'CourtBooking',
          entityId: bookingId,
          summary: 'Open Play cancelled',
          before: { openPlay: true },
          after: {
            openPlayCancelledAt: now.toISOString(),
            courtFreed: booking.isVenueHosted,
          },
          metadata: { venueName: venue.name, venueTimezone: venue.timezone },
        });
        return {
          emails,
          venueName: venue.name,
          courtName: booking.court.name,
          startsAt: booking.bookDate.toISOString(),
          timezone: venue.timezone,
        };
      }, INTERACTIVE_TX_OPTIONS);
    } catch (error) {
      if (isRetryableTransactionError(error))
        throw new ConflictException('Game is busy. Please try again.');
      throw error;
    }
  }
}
