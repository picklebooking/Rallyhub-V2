import {
  ACTION_LABEL,
  type ActivityAction,
} from '../activity-log/activity-log.actions';
import type { ActivityEntryInput } from '../activity-log/activity-log.types';
import { changedFields } from '../activity-log/activity-log.redact';
import type { ITenantGeneric } from '../interface/ITenantMember.interface';

export function memberActivity(
  action: ActivityAction,
  before: ITenantGeneric | null,
  after: ITenantGeneric | null,
): ActivityEntryInput {
  const member = after ?? before;
  if (!member) throw new Error('Membership snapshot is required');
  const snapshot = (row: ITenantGeneric | null) =>
    row
      ? {
          userId: row.userId,
          role: row.role,
          venueId: row.venueId,
          isActive: row.isActive,
        }
      : null;
  const fields =
    action === 'TEAM_MEMBER_ROLE_CHANGED'
      ? (['role'] as const)
      : action === 'TEAM_MEMBER_SCOPE_CHANGED'
        ? (['venueId'] as const)
        : (['userId', 'role', 'venueId', 'isActive'] as const);
  return {
    tenantId: member.tenantId,
    venueId: before ? before.venueId : member.venueId,
    action,
    entityType: 'TenantMember',
    entityId: member.id,
    summary: ACTION_LABEL[action],
    ...changedFields(snapshot(before), snapshot(after), fields),
  };
}
