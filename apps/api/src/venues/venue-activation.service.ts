import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class VenueActivationService {
  private readonly logger = new Logger(VenueActivationService.name);

  constructor(private readonly prisma: PrismaService) {}

  async activateIfReady(venueId: string): Promise<void> {
    try {
      await this.prisma.db.venue.updateMany({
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
    } catch {
      this.logger.error(`Could not activate ready venue ${venueId}.`);
    }
  }
}
