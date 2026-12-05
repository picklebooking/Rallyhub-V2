import {
  ACTION_LABEL,
  type ActivityAction,
} from '../activity-log/activity-log.actions';
import type { ActivityEntryInput } from '../activity-log/activity-log.types';
import { changedFields } from '../activity-log/activity-log.redact';
import type { Court, Venue } from '../generated/prisma/client';

type CourtVenue = Pick<Venue, 'id' | 'tenantId' | 'name' | 'timezone'>;

export function courtActivity(
  action: Extract<
    ActivityAction,
    'COURT_CREATED' | 'COURT_UPDATED' | 'COURT_DELETED'
  >,
  venue: CourtVenue,
  before: Court | null,
  after: Court | null,
): ActivityEntryInput {
  const court = (after ?? before) as Court;
  const snapshot = (row: Court | null) =>
    row ? { name: row.name, status: row.status } : null;
  const diff = changedFields(snapshot(before), snapshot(after), [
    'name',
    'status',
  ]);
  return {
    tenantId: venue.tenantId,
    venueId: venue.id,
    action,
    entityType: 'Court',
    entityId: court.id,
    entityLabel: court.name,
    summary: ACTION_LABEL[action],
    metadata: { venueName: venue.name, venueTimezone: venue.timezone },
    ...diff,
  };
}
