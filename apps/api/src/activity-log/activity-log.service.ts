import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { ActivityLogRepository } from './activity-log.repository';
import { truncateText } from './activity-log.redact';
import type { ActivityActor, ActivityEntryInput } from './activity-log.types';

@Injectable()
export class ActivityLogService {
  constructor(private readonly repository: ActivityLogRepository) {}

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
}
