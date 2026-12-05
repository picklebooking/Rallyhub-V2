import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { ActivityActorFacts } from './activity-log.types';

/**
 * Append-only: this repository deliberately has no update or delete method.
 */
@Injectable()
export class ActivityLogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async insert(
    tx: Prisma.TransactionClient,
    row: {
      tenantId: string | null;
      venueId: string | null;
      actorId: string | null;
      actorName: string;
      actorEmail: string | null;
      actorRole: string;
      action: string;
      entityType: string;
      entityId: string | null;
      entityLabel: string | null;
      summary: string;
      before: Record<string, unknown> | null;
      after: Record<string, unknown> | null;
      metadata: Record<string, unknown> | null;
    },
  ): Promise<void> {
    const json = (v: Record<string, unknown> | null) =>
      v === null ? Prisma.DbNull : (v as Prisma.InputJsonValue);
    await tx.activityLog.create({
      data: {
        ...row,
        before: json(row.before),
        after: json(row.after),
        metadata: json(row.metadata),
      },
    });
  }

  async findActorFacts(
    userId: string,
    tenantId: string | null,
  ): Promise<ActivityActorFacts> {
    const user = await this.prisma.db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { name: true, email: true, isPlatformAdmin: true },
    });
    const memberships =
      tenantId === null
        ? []
        : await this.prisma.db.tenantMember.findMany({
            where: { userId, tenantId, isActive: true },
            select: { role: true, venueId: true },
          });
    return { ...user, memberships };
  }
}
