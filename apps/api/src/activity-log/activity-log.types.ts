import type { ActivityActorRole } from '@workspace/shared';
import type { ActivityAction } from './activity-log.actions';

/** Who did it, snapshotted at write time so the entry stays readable later. */
export type ActivityActor = {
  userId: string | null;
  name: string;
  email: string | null;
  role: ActivityActorRole;
};

export type ActivityEntryInput = {
  /** null = platform-level event (visible to platform admins only). */
  tenantId: string | null;
  venueId?: string | null;
  action: ActivityAction;
  entityType: string;
  entityId?: string | null;
  entityLabel?: string | null;
  summary: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
};

/**
 * Callback a transactional repository invokes inside its transaction with the
 * locked / updated rows, so before/after reflect what was actually committed.
 */
export type AuditBuilder<S> = (state: S) => ActivityEntryInput;

export type ActivityActorFacts = {
  name: string;
  email: string;
  isPlatformAdmin: boolean;
  memberships: { role: 'OWNER' | 'STAFF'; venueId: string | null }[];
};

/** Which rows a reader may see within one tenant. */
export type ActivityScope = {
  /** null = platform-level events, readable by platform admins only. */
  tenantId: string | null;
  /** 'ALL' = every venue plus tenant-level rows; otherwise only these venues. */
  venueIds: 'ALL' | string[];
};

export type ActivityListFilter = {
  venueId?: string;
  actorId?: string;
  actions?: string[];
  entityType?: string;
  from?: Date;
  to?: Date;
  /** Exclusive upper bound on seq (previous page's last seq). */
  cursor?: bigint;
  /** Also read the archive table (same scope, merged by seq). */
  includeArchived?: boolean;
  limit: number;
};
