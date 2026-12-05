import { Injectable } from '@nestjs/common';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type { ActivityActor } from '../activity-log/activity-log.types';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';
import { PrismaService } from '../prisma/prisma.service';
import { venueSubject } from './venue-activity';

@Injectable()
export class VenueActivationRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}

  /**
   * Flips PENDING to ACTIVE when the venue is ready. The status change and its
   * VENUE_ACTIVATED entry commit together, and the entry exists only when this
   * call really made the transition (the update is conditional on PENDING).
   */
  async activateIfReady(venueId: string, actor: ActivityActor): Promise<void> {
    await this.prisma.db.$transaction(async (tx) => {
      const { count } = await tx.venue.updateMany({
        where: {
          id: venueId,
          status: 'PENDING',
          tenant: { is: { status: 'ACTIVE' } },
          hourlyRate: { not: null },
          paymentQrKey: { not: null },
          courts: { some: { status: 'ACTIVE' } },
        },
        data: { status: 'ACTIVE' },
      });
      if (count === 0) return;
      const venue = await tx.venue.findUniqueOrThrow({
        where: { id: venueId },
      });
      await this.activity.record(tx, actor, {
        ...venueSubject(venue),
        action: 'VENUE_ACTIVATED',
        summary: 'Venue activated',
        before: { status: 'PENDING' },
        after: { status: 'ACTIVE' },
      });
    }, INTERACTIVE_TX_OPTIONS);
  }
}
