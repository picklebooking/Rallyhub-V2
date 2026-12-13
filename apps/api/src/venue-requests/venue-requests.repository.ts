import { Injectable } from '@nestjs/common';
import type { Prisma, VenueRequest } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const LIST_LIMIT = 200;

@Injectable()
export class VenueRequestsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Stores the request unless this email already has `maxOpen` waiting. */
  async createWithinCap(
    data: Prisma.VenueRequestCreateInput,
    maxOpen: number,
  ): Promise<void> {
    await this.prisma.db.$transaction(async (tx) => {
      // Parallel sends for one email queue here, so the count stays true.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${data.email}))`;
      const open = await tx.venueRequest.count({
        where: { email: data.email, handledAt: null },
      });
      if (open < maxOpen) await tx.venueRequest.create({ data });
    });
  }

  /** Waiting ones first, so marking some done brings older ones into view. */
  list(): Promise<VenueRequest[]> {
    return this.prisma.db.venueRequest.findMany({
      orderBy: [
        { handledAt: { sort: 'desc', nulls: 'first' } },
        { createdAt: 'desc' },
      ],
      take: LIST_LIMIT,
    });
  }

  /** Returns false when no request has this id. */
  async setHandled(id: string, handledAt: Date | null): Promise<boolean> {
    const { count } = await this.prisma.db.venueRequest.updateMany({
      where: { id },
      data: { handledAt },
    });
    return count > 0;
  }
}
