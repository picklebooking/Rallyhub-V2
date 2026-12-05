import {
  ACTION_LABEL,
  type ActivityAction,
} from '../activity-log/activity-log.actions';
import type { ActivityEntryInput } from '../activity-log/activity-log.types';
import {
  changedFields,
  maskPhone,
  truncateText,
} from '../activity-log/activity-log.redact';
import type { ITenant } from '../interface/ITenant.interface';

export function tenantActivity(
  action: ActivityAction,
  before: ITenant | null,
  after: ITenant,
): ActivityEntryInput {
  const snapshot = (row: ITenant | null) =>
    row
      ? {
          name: truncateText(row.name),
          status: row.status,
          email: row.email,
          phone: row.phone,
          primaryColor: row.primaryColor,
          tenantOwnerName: truncateText(row.tenantOwnerName),
        }
      : null;
  const fields =
    action === 'TENANT_DELETED' || action === 'TENANT_STATUS_CHANGED'
      ? (['status'] as const)
      : ([
          'name',
          'status',
          'email',
          'phone',
          'primaryColor',
          'tenantOwnerName',
        ] as const);
  const diff = changedFields(snapshot(before), snapshot(after), fields);
  // Compare the real values first so changing only a hidden phone prefix is
  // still audited; only masked values may leave this builder.
  for (const side of [diff.before, diff.after]) {
    if (side && Object.hasOwn(side, 'phone'))
      side.phone = maskPhone(side.phone as string | null);
  }
  return {
    tenantId: after.id,
    action,
    entityType: 'Tenant',
    entityId: after.id,
    entityLabel: after.name,
    summary: ACTION_LABEL[action],
    ...diff,
  };
}
