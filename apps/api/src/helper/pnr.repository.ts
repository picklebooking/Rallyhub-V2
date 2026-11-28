import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PNRRepository {
  constructor(private readonly prisma: PrismaService) {}

  async referenceExists(reference: string): Promise<boolean> {
    const [booking, reservation] = await Promise.all([
      this.prisma.db.courtBooking.findUnique({
        where: { referenceId: reference },
        select: { id: true },
      }),
      this.prisma.db.reservation.findUnique({
        where: { reference },
        select: { id: true },
      }),
    ]);
    return booking !== null || reservation !== null;
  }
}
