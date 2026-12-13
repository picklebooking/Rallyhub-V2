import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { PlayerReservation } from './players.rules';
@Injectable()
export class PlayersRepository {
  constructor(private readonly prisma: PrismaService) {}
  findVenue(id: string) {
    return this.prisma.db.venue.findUnique({
      where: { id },
      select: { id: true, tenantId: true, timezone: true },
    });
  }
  async list(venueId: string, tenantId: string): Promise<PlayerReservation[]> {
    const rows = await this.prisma.db.reservation.findMany({
      where: {
        venueId,
        venue: { tenantId },
        status: 'CONFIRMED',
        bookings: { none: { isVenueHosted: true } },
      },
      select: {
        id: true,
        userId: true,
        user: { select: { name: true, email: true } },
        guestName: true,
        guestPhone: true,
        total: true,
        schedules: { select: { dateTimeVacant: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
    return rows.map((row) => ({ ...row, total: row.total.toFixed(2) }));
  }
}
