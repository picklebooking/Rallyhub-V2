import type { ActivityLogEntry } from '@workspace/shared';
import { localParts } from '../court-book/booking-rules';
import { csvCell } from '../reservations/reservation-csv';
import { ACTION_LABEL, type ActivityAction } from './activity-log.actions';

const HEADER = 'Time,Actor,Role,Action,Subject,Venue,Summary,Before,After';

const pad = (n: number): string => String(n).padStart(2, '0');

/** Venue-local `YYYY-MM-DD HH:mm` when a timezone was snapshotted, else UTC with a Z. */
function formatTime(entry: ActivityLogEntry): string {
  const tz = entry.metadata?.venueTimezone;
  const at = new Date(entry.createdAt);
  if (typeof tz === 'string' && tz) {
    const p = localParts(at, tz);
    return `${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}`;
  }
  const iso = at.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)}Z`;
}

function json(value: Record<string, unknown> | null): string {
  return value === null ? '' : JSON.stringify(value);
}

/** Every cell goes through csvCell, so formula injection is neutralised everywhere. */
export function buildActivityLogCsv(rows: ActivityLogEntry[]): string {
  const lines = rows.map((entry) => {
    const venue = entry.metadata?.venueName;
    return [
      formatTime(entry),
      entry.actorName,
      entry.actorRole,
      ACTION_LABEL[entry.action as ActivityAction] ?? entry.action,
      entry.entityLabel ?? entry.entityType,
      typeof venue === 'string' ? venue : (entry.venueId ?? ''),
      entry.summary,
      json(entry.before),
      json(entry.after),
    ]
      .map(csvCell)
      .join(',');
  });
  return [HEADER, ...lines].join('\r\n') + '\r\n';
}
