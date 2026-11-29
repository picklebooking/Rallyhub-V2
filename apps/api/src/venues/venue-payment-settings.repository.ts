import { Injectable } from '@nestjs/common';
import type { Venue } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';

@Injectable()
export class VenuePaymentSettingsRepository {
  constructor(private readonly prisma: PrismaService) {}
  async replaceQr(
    venueId: string,
    tenantId: string,
    key: string,
  ): Promise<{ venue: Venue; oldKey: string | null }> {
    return this.prisma.db.$transaction(async (tx) => {
      const previous = await tx.venue.update({
        where: { id: venueId, tenantId },
        data: { updatedAt: new Date() },
        select: { paymentQrKey: true },
      });
      const venue = await tx.venue.update({
        where: { id: venueId, tenantId },
        data: { paymentQrKey: key },
      });
      return { venue, oldKey: previous.paymentQrKey };
    }, INTERACTIVE_TX_OPTIONS);
  }
}
