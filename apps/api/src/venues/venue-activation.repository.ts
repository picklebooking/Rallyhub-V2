import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class VenueActivationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async activateIfReady(venueId: string): Promise<void> {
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
  }
}
