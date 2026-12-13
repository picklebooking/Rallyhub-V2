import { StaffOpenPlayCancelRepository } from './staff-open-play-cancel.repository';
import { MailService } from '../mail/mail.service';
import { openPlayCancelledEmail } from '../mail/templates/open-play-cancelled-email';
import type { CreateHostedGameRequest } from '@workspace/shared';
import { HostedGameRepository } from './hosted-game.repository';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { VenueOpenPlayResponse } from '@workspace/shared';
import { AuthorizationService } from '../authorization/authorization.service';
import { resolveVenueDateRange } from '../reservations/venue-date-range';
import { OpenPlayRepository } from './open-play.repository';

@Injectable()
export class VenueOpenPlayService {
  constructor(
    private readonly repository: OpenPlayRepository,
    private readonly authorization: AuthorizationService,
    private readonly hosted: HostedGameRepository,
    private readonly activity: ActivityLogService,
    private readonly cancellation: StaffOpenPlayCancelRepository,
    private readonly mail: MailService,
  ) {}

  async cancel(
    venueId: string,
    userId: string,
    bookingId: string,
  ): Promise<void> {
    const venue = await this.repository.findVenueForStaff(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      userId,
      venue.tenantId,
      venueId,
    );
    const result = await this.cancellation.cancel(
      venueId,
      venue.tenantId,
      bookingId,
      await this.activity.resolveActor(userId, venue.tenantId),
    );
    for (const email of result.emails) {
      try {
        const sent = await this.mail.send({
          to: email,
          ...openPlayCancelledEmail(result),
        });
        if (sent.status === 'failed')
          new Logger(VenueOpenPlayService.name).warn(
            'Open Play cancellation email failed.',
          );
      } catch {
        new Logger(VenueOpenPlayService.name).warn(
          'Open Play cancellation email failed.',
        );
      }
    }
  }

  async create(venueId: string, userId: string, dto: CreateHostedGameRequest) {
    const venue = await this.repository.findVenueForStaff(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      userId,
      venue.tenantId,
      venueId,
    );
    return this.hosted.create(
      venueId,
      venue.tenantId,
      dto,
      await this.activity.resolveActor(userId, venue.tenantId),
    );
  }

  async list(
    venueId: string,
    userId: string,
    from: string,
    to: string,
  ): Promise<VenueOpenPlayResponse> {
    const venue = await this.repository.findVenueForStaff(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      userId,
      venue.tenantId,
      venue.id,
    );
    const range = resolveVenueDateRange(from, to, venue.timezone);
    const games = await this.repository.listVenueGames({
      venueId,
      start: range.start,
      end: range.end,
    });
    return {
      timezone: venue.timezone,
      cancelled: await this.repository.listVenueCancelled({
        venueId,
        start: range.start,
        end: range.end,
      }),
      games: games.map((game) => ({
        bookingId: game.bookingId,
        start: game.start.toISOString(),
        end: game.end.toISOString(),
        court: { id: game.court.id, name: game.court.name },
        capacity: game.capacity,
        confirmedSeats: game.confirmedSeats,
        isPublic: game.isPublic,
        hostName: game.hostName,
        isVenueHosted: game.isVenueHosted,
      })),
    };
  }
}
