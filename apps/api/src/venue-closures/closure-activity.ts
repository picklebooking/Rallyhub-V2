import {
  ACTION_LABEL,
  type ActivityAction,
} from '../activity-log/activity-log.actions';
import type { ActivityEntryInput } from '../activity-log/activity-log.types';
import {
  changedFields,
  truncateText,
} from '../activity-log/activity-log.redact';
import type { VenueClosure } from '../generated/prisma/client';

export type ClosureVenue = {
  id: string;
  tenantId: string;
  name: string;
  timezone: string;
  courts: { id: string; name: string }[];
};

function localTime(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

function snapshot(row: VenueClosure | null, venue: ClosureVenue) {
  if (!row) return null;
  const names = new Map(venue.courts.map((court) => [court.id, court.name]));
  return {
    scope: row.scope,
    courts:
      row.scope === 'VENUE'
        ? 'All courts'
        : row.courtIds.map((id) => names.get(id) ?? 'Removed court').join(', '),
    reason: row.reason,
    note: truncateText(row.note),
    localDate: row.localDate,
    hours: row.allDay
      ? 'All day'
      : `${localTime(row.startsAt, venue.timezone)} to ${localTime(row.endsAt, venue.timezone)}`,
  };
}

const FIELDS = [
  'scope',
  'courts',
  'reason',
  'note',
  'localDate',
  'hours',
] as const;

export function closureActivity(
  action: Extract<
    ActivityAction,
    'CLOSURE_CREATED' | 'CLOSURE_UPDATED' | 'CLOSURE_DELETED'
  >,
  venue: ClosureVenue,
  before: VenueClosure | null,
  after: VenueClosure | null,
): ActivityEntryInput {
  const row = (after ?? before) as VenueClosure;
  const diff = changedFields(
    snapshot(before, venue),
    snapshot(after, venue),
    FIELDS,
  );
  return {
    tenantId: venue.tenantId,
    venueId: venue.id,
    action,
    entityType: 'Closure',
    entityId: row.id,
    entityLabel: `${row.reason.toLowerCase().replace(/_/g, ' ')} on ${row.localDate}`,
    summary: ACTION_LABEL[action],
    metadata: { venueName: venue.name, venueTimezone: venue.timezone },
    ...diff,
  };
}
