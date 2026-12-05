import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  ACTION_CATEGORY,
  ACTION_LABEL,
  type ActivityAction,
} from './activity-log.actions';
import type { ActivityLogEntry } from '@workspace/shared';
import type {
  ActivityActorFacts,
  ActivityListFilter,
  ActivityScope,
} from './activity-log.types';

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

  /**
   * Newest first by seq. Always ANDs the reader's scope; a filter can only
   * narrow it. With `includeArchived`, the archive is read with the same
   * predicate and the two sorted lists are merged by seq, so ordering never
   * depends on which table a row currently lives in.
   */
  async list(
    scope: ActivityScope,
    filter: ActivityListFilter,
  ): Promise<ActivityLogEntry[]> {
    const where = this.where(scope, filter);
    const orderBy = { seq: 'desc' as const };
    const [hot, cold] = await Promise.all([
      this.prisma.db.activityLog.findMany({
        where,
        orderBy,
        take: filter.limit,
      }),
      filter.includeArchived
        ? this.prisma.db.activityLogArchive.findMany({
            where: where as Prisma.ActivityLogArchiveWhereInput,
            orderBy,
            take: filter.limit,
          })
        : Promise.resolve([]),
    ]);
    return [...hot, ...cold]
      .sort((a, b) => (a.seq === b.seq ? 0 : a.seq > b.seq ? -1 : 1))
      .slice(0, filter.limit)
      .map((row) => this.toEntry(row));
  }

  private where(
    scope: ActivityScope,
    filter: ActivityListFilter,
  ): Prisma.ActivityLogWhereInput {
    const and: Prisma.ActivityLogWhereInput[] = [];
    if (scope.venueIds !== 'ALL') and.push({ venueId: { in: scope.venueIds } });
    if (filter.venueId) and.push({ venueId: filter.venueId });
    if (filter.actorId) and.push({ actorId: filter.actorId });
    if (filter.actions) and.push({ action: { in: filter.actions } });
    if (filter.entityType) and.push({ entityType: filter.entityType });
    if (filter.from) and.push({ createdAt: { gte: filter.from } });
    if (filter.to) and.push({ createdAt: { lte: filter.to } });
    if (filter.cursor !== undefined) and.push({ seq: { lt: filter.cursor } });
    return { tenantId: scope.tenantId, AND: and };
  }

  private toEntry(row: Prisma.ActivityLogGetPayload<object>): ActivityLogEntry {
    return {
      id: row.id,
      seq: row.seq.toString(),
      tenantId: row.tenantId,
      venueId: row.venueId,
      actorId: row.actorId,
      actorName: row.actorName,
      actorEmail: row.actorEmail,
      actorRole: row.actorRole as ActivityLogEntry['actorRole'],
      action: row.action,
      actionLabel: ACTION_LABEL[row.action as ActivityAction] ?? row.action,
      category: ACTION_CATEGORY[row.action as ActivityAction] ?? null,
      entityType: row.entityType,
      entityId: row.entityId,
      entityLabel: row.entityLabel,
      summary: row.summary,
      before: row.before as Record<string, unknown> | null,
      after: row.after as Record<string, unknown> | null,
      metadata: row.metadata as Record<string, unknown> | null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async filterOptions(scope: ActivityScope): Promise<{
    actors: { id: string; name: string }[];
    venues: { id: string; name: string }[];
  }> {
    // Platform-level entries have no venues or filter options.
    if (scope.tenantId === null) return { actors: [], venues: [] };
    const tenantId = scope.tenantId;
    const venueWhere: Prisma.ActivityLogWhereInput =
      scope.venueIds === 'ALL' ? {} : { venueId: { in: scope.venueIds } };
    const actorWhere = { tenantId, actorId: { not: null }, ...venueWhere };
    const [hotActors, coldActors, venues] = await Promise.all([
      this.prisma.db.activityLog.groupBy({
        by: ['actorId', 'actorName'],
        where: actorWhere,
        _max: { seq: true },
        orderBy: { _max: { seq: 'desc' } },
      }),
      // People who only acted before archiving still belong in the filter.
      this.prisma.db.activityLogArchive.groupBy({
        by: ['actorId', 'actorName'],
        where: actorWhere as Prisma.ActivityLogArchiveWhereInput,
        _max: { seq: true },
        orderBy: { _max: { seq: 'desc' } },
      }),
      this.prisma.db.venue.findMany({
        where: {
          tenantId,
          ...(scope.venueIds === 'ALL' ? {} : { id: { in: scope.venueIds } }),
        },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);
    const seen = new Set<string>();
    const unique: { id: string; name: string }[] = [];
    for (const a of [...hotActors, ...coldActors]) {
      if (a.actorId && !seen.has(a.actorId)) {
        seen.add(a.actorId);
        unique.push({ id: a.actorId, name: a.actorName });
      }
    }
    return { actors: unique, venues };
  }
}
