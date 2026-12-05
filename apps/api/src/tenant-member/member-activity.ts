import {
  ACTION_LABEL,
  type ActivityAction,
} from '../activity-log/activity-log.actions';
import type { ActivityEntryInput } from '../activity-log/activity-log.types';
import {
  changedFields,
  truncateText,
} from '../activity-log/activity-log.redact';
import type { ITenantGeneric } from '../interface/ITenantMember.interface';

export type MemberIdentity = { name: string; email: string };

export function memberActivity(
  action: ActivityAction,
  before: ITenantGeneric | null,
  after: ITenantGeneric | null,
  identity: MemberIdentity,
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
  const diff = changedFields(snapshot(before), snapshot(after), fields);
  const subject = {
    memberName: truncateText(identity.name),
    memberEmail: identity.email,
  };
  return {
    tenantId: member.tenantId,
    venueId: before ? before.venueId : member.venueId,
    action,
    entityType: 'TenantMember',
    entityId: member.id,
    entityLabel: identity.name || identity.email,
    summary: ACTION_LABEL[action],
    before: diff.before ? { ...diff.before, ...subject } : null,
    after: diff.after ? { ...diff.after, ...subject } : null,
  };
}
