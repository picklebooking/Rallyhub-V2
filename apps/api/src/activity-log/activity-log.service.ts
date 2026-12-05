import { ForbiddenException, Injectable } from '@nestjs/common';
import type {
  ActivityLogFiltersResponse,
  ListActivityLogQuery,
  ListActivityLogResponse,
} from '@workspace/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AuthorizationRepository } from '../authorization/authorization.repository';
import { ErrorConstant } from '../constants/error-code.constant';
import { ACTION_CATEGORY, ACTIVITY_ACTIONS } from './activity-log.actions';
import { buildActivityLogCsv } from './activity-log-csv';
import { ActivityLogExportSettings } from './activity-log-export-settings';
import type { ActivityAction } from './activity-log.actions';
import type { Prisma } from '../generated/prisma/client';
import { ActivityLogRepository } from './activity-log.repository';
import { truncateText } from './activity-log.redact';
import type {
  ActivityActor,
  ActivityEntryInput,
  ActivityScope,
} from './activity-log.types';

@Injectable()
export class ActivityLogService {
  constructor(
    private readonly repository: ActivityLogRepository,
    private readonly authorization: AuthorizationRepository,
    private readonly prisma: PrismaService,
    private readonly exportSettings: ActivityLogExportSettings,
  ) {}

  /**
   * Resolve the actor's snapshot. Call this BEFORE opening the business
   * transaction so it never runs under court locks.
   * Role precedence: platform admin, then tenant-wide owner, then staff.
   */
  async resolveActor(
    userId: string,
    tenantId: string | null,
  ): Promise<ActivityActor> {
    const facts = await this.repository.findActorFacts(userId, tenantId);
    const owner = facts.memberships.some(
      (m) => m.role === 'OWNER' && m.venueId === null,
    );
    return {
      userId,
      name: facts.name,
      email: facts.email,
      role: facts.isPlatformAdmin
        ? 'PLATFORM_ADMIN'
        : owner
          ? 'OWNER'
          : 'STAFF',
    };
  }

  systemActor(): ActivityActor {
    return { userId: null, name: 'System', email: null, role: 'SYSTEM' };
  }

  /** Writes one entry inside the caller's transaction. */
  async record(
    tx: Prisma.TransactionClient,
    actor: ActivityActor,
    entry: ActivityEntryInput,
  ): Promise<void> {
    await this.repository.insert(tx, {
      tenantId: entry.tenantId,
      venueId: entry.venueId ?? null,
      actorId: actor.userId,
      actorName: actor.name,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      entityLabel: truncateText(entry.entityLabel ?? null),
      summary: truncateText(entry.summary) ?? '',
      before: entry.before ?? null,
      after: entry.after ?? null,
      metadata: entry.metadata ?? null,
    });
  }

  private async scopeFor(userId: string, tenantId: string) {
    const scope = await this.authorization.getActivityScope(userId, tenantId);
    if (!scope)
      throw new ForbiddenException(
        ErrorConstant.AUTHORIZATION_MESSAGES.FORBIDDEN,
      );
    return { tenantId, venueIds: scope.venueIds };
  }

  async list(
    userId: string,
    tenantId: string,
    query: ListActivityLogQuery,
  ): Promise<ListActivityLogResponse> {
    return this.page(await this.scopeFor(userId, tenantId), query);
  }

  /** Platform-level entries (null tenant): invites and similar. Platform admins only. */
  async listPlatform(
    userId: string,
    query: ListActivityLogQuery,
  ): Promise<ListActivityLogResponse> {
    if (!(await this.authorization.isPlatformAdmin(userId)))
      throw new ForbiddenException(
        ErrorConstant.AUTHORIZATION_MESSAGES.FORBIDDEN,
      );
    return this.page({ tenantId: null, venueIds: 'ALL' }, query);
  }

  async filters(
    userId: string,
    tenantId: string,
  ): Promise<ActivityLogFiltersResponse> {
    return this.repository.filterOptions(await this.scopeFor(userId, tenantId));
  }

  /**
   * CSV of the filtered view, capped. The export is itself logged, in a
   * transaction that commits before the CSV is returned: if the insert
   * fails the caller gets an error and no file.
   */
  async exportCsv(
    userId: string,
    tenantId: string,
    query: ListActivityLogQuery,
  ): Promise<{ csv: string; filename: string; truncated: boolean }> {
    const scope = await this.scopeFor(userId, tenantId);
    const actor = await this.resolveActor(userId, tenantId);
    const cap = this.exportSettings.limit;
    const rows = await this.repository.list(scope, {
      venueId: query.venueId,
      actorId: query.actorId,
      actions: this.actionsFor(query),
      entityType: query.entityType,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      includeArchived: query.includeArchived,
      limit: cap + 1,
    });
    const truncated = rows.length > cap;
    const exported = rows.slice(0, cap);
    const { cursor: _cursor, limit: _limit, ...filters } = query;
    void _cursor;
    void _limit;
    // Build the file first: a failed export must never leave a success entry.
    const csv = buildActivityLogCsv(exported);
    await this.prisma.db.$transaction((tx) =>
      this.record(tx, actor, {
        tenantId,
        action: ACTIVITY_ACTIONS.ACTIVITY_LOG_EXPORTED,
        entityType: 'ActivityLog',
        summary: `Exported ${exported.length} activity log row${exported.length === 1 ? '' : 's'}`,
        metadata: { filters, rowCount: exported.length, truncated },
      }),
    );
    return {
      csv,
      filename: `activity-log-${new Date().toISOString().slice(0, 10)}.csv`,
      truncated,
    };
  }

  private async page(
    scope: ActivityScope,
    query: ListActivityLogQuery,
  ): Promise<ListActivityLogResponse> {
    const limit = Math.min(query.limit ?? 50, 100);
    const rows = await this.repository.list(scope, {
      venueId: query.venueId,
      actorId: query.actorId,
      actions: this.actionsFor(query),
      entityType: query.entityType,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      cursor: query.cursor ? BigInt(query.cursor) : undefined,
      includeArchived: query.includeArchived,
      limit: limit + 1,
    });
    const items = rows.slice(0, limit);
    return {
      items,
      nextCursor: rows.length > limit ? items[items.length - 1].seq : null,
    };
  }

  /** A specific action wins over a category; both narrow, neither widens scope. */
  private actionsFor(query: ListActivityLogQuery): string[] | undefined {
    if (query.action) return [query.action];
    if (!query.category) return undefined;
    return (Object.values(ACTIVITY_ACTIONS) as ActivityAction[]).filter(
      (action) => ACTION_CATEGORY[action] === query.category,
    );
  }
}
