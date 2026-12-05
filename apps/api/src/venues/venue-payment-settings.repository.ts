import { ActivityLogService } from '../activity-log/activity-log.service';
import type {
  ActivityActor,
  AuditBuilder,
} from '../activity-log/activity-log.types';
import type { PutVenuePaymentSettingsDto } from './dto/put-venue-payment-settings.dto';
import { Injectable } from '@nestjs/common';
import type { Venue } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';

@Injectable()
export class VenuePaymentSettingsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}
  updateSettings(
    venueId: string,
    tenantId: string,
    data: PutVenuePaymentSettingsDto,
    actor: ActivityActor,
    audit: AuditBuilder<{ before: Venue; after: Venue }>,
  ): Promise<Venue> {
    return this.prisma.db.$transaction(async (tx) => {
      const before = await tx.venue.update({
        where: { id: venueId, tenantId },
        data: { updatedAt: new Date() },
      });
      const after = await tx.venue.update({
        where: { id: venueId, tenantId },
        data,
      });
      const entry = audit({ before, after });
      if (entry.before || entry.after)
        await this.activity.record(tx, actor, entry);
      return after;
    }, INTERACTIVE_TX_OPTIONS);
  }
  async replaceQr(
    venueId: string,
    tenantId: string,
    key: string,
    actor: ActivityActor,
    audit: AuditBuilder<{ before: Venue; after: Venue }>,
  ): Promise<{ venue: Venue; oldKey: string | null }> {
    return this.prisma.db.$transaction(async (tx) => {
      const previous = await tx.venue.update({
        where: { id: venueId, tenantId },
        data: { updatedAt: new Date() },
      });
      const venue = await tx.venue.update({
        where: { id: venueId, tenantId },
        data: { paymentQrKey: key },
      });
      if (previous.paymentQrKey !== key)
        await this.activity.record(
          tx,
          actor,
          audit({ before: previous, after: venue }),
        );
      return { venue, oldKey: previous.paymentQrKey };
    }, INTERACTIVE_TX_OPTIONS);
  }
}
