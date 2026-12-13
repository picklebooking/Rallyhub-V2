import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateHostedGameRequest } from '@workspace/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  INTERACTIVE_TX_OPTIONS,
  isRetryableTransactionError,
} from '../prisma/interactive-transaction';
import { lockCourts, checkSlotAndPrice } from '../reservations/reserve-in-tx';
import { ReservationRejected } from '../reservations/reservation-types';
import { bookableCourtWhere } from '../courts/court-bookability';
import { bookingRulesFromRecord } from '../court-book/booking-rules';
import { OpenPlayTokenHelper } from '../helper/open-play-token.helper';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type { ActivityActor } from '../activity-log/activity-log.types';
import { ErrorConstant } from '../constants/error-code.constant';
@Injectable()
export class HostedGameRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly token: OpenPlayTokenHelper,
    private readonly activity: ActivityLogService,
  ) {}
  async create(
    venueId: string,
    tenantId: string,
    input: CreateHostedGameRequest,
    actor: ActivityActor,
  ): Promise<{ bookingId: string }> {
    try {
      return await this.prisma.db.$transaction(async (tx) => {
        const now = new Date();
        await lockCourts(tx, { venueId, courtIds: [input.courtId], now });
        if (
          !(await tx.court.findFirst({
            where: {
              id: input.courtId,
              venueId,
              ...bookableCourtWhere(),
              venue: {
                tenantId,
                status: 'ACTIVE',
                tenant: { status: 'ACTIVE' },
              },
            },
          }))
        )
          throw new ConflictException('Court is not bookable.');
        const venue = await tx.venue.findFirstOrThrow({
          where: { id: venueId, tenantId },
          include: { bookingSettings: { include: { openingHours: true } } },
        });
        const start = new Date(input.start);
        await checkSlotAndPrice(tx, {
          venue,
          courtId: input.courtId,
          start,
          durationHours: input.durationHours,
          now,
          rules: bookingRulesFromRecord(venue.bookingSettings),
          skipLeadRules: true,
          alignment: 'STAFF',
          skipPricing: true,
        });
        const reference = `RH-${randomUUID()}`;
        const reservation = await tx.reservation.create({
          data: {
            venueId,
            reference,
            source: 'MANUAL',
            status: 'CONFIRMED',
            confirmedAt: now,
            resolvedById: actor.userId,
            total: 0,
          },
          select: { id: true },
        });
        const common = {
          venueId,
          courtId: input.courtId,
          reservationId: reservation.id,
          referenceId: `${reference}-1`,
          isActive: true,
        };
        await tx.courtSchedule.create({
          data: {
            ...common,
            bookedDate: start,
            dateTimeVacant: new Date(+start + input.durationHours * 3600000),
            hoursBooked: input.durationHours,
            isVacant: false,
          },
        });
        const booking = await tx.courtBooking.create({
          data: {
            ...common,
            bookDate: start,
            isOpenPlay: true,
            isVenueHosted: true,
            totalPrice: 0,
            openPlayCapacity: input.capacity,
            isOpenPlayPublic: input.isPublic,
            openPlayJoinToken: this.token.generate(),
          },
        });
        await this.activity.record(tx, actor, {
          tenantId,
          venueId,
          action: 'OPEN_PLAY_HOSTED_CREATED',
          entityType: 'CourtBooking',
          entityId: booking.id,
          summary: 'Venue-hosted Open Play created',
          after: {
            startsAt: start.toISOString(),
            capacity: input.capacity,
            isPublic: input.isPublic,
          },
          metadata: { venueName: venue.name, venueTimezone: venue.timezone },
        });
        return { bookingId: booking.id };
      }, INTERACTIVE_TX_OPTIONS);
    } catch (error) {
      if (error instanceof ReservationRejected) {
        const o = error.outcome;
        if (o.kind === 'RULE_VIOLATION')
          throw new BadRequestException({
            code: o.code,
            message: ErrorConstant.BOOKING_MESSAGES[o.code],
          });
        throw new ConflictException({
          code: o.kind,
          message:
            o.kind === 'SLOT_TAKEN'
              ? 'The court is already booked.'
              : 'Court is not bookable.',
        });
      }
      if (isRetryableTransactionError(error))
        throw new ConflictException('The court is busy. Please try again.');
      throw error;
    }
  }
}
