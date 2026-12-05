import {
  ACTION_LABEL,
  type ActivityAction,
} from '../activity-log/activity-log.actions';
import type { ActivityEntryInput } from '../activity-log/activity-log.types';
import type { OpenPlayBookingRecord } from './open-play.repository';

/** Staff-side open play entries; the court name travels in metadata. */
export function openPlayActivity(
  action: Extract<
    ActivityAction,
    'OPEN_PLAY_ENABLED' | 'OPEN_PLAY_VISIBILITY_CHANGED'
  >,
  booking: OpenPlayBookingRecord,
  change: {
    before: Record<string, unknown>;
    after: Record<string, unknown>;
  },
): ActivityEntryInput {
  const venue = booking.court.venue;
  return {
    tenantId: venue.tenantId,
    venueId: booking.venueId,
    action,
    entityType: 'Booking',
    entityId: booking.id,
    entityLabel: booking.court.name,
    summary: ACTION_LABEL[action],
    before: change.before,
    after: change.after,
    metadata: {
      venueName: venue.name,
      venueTimezone: venue.timezone,
      court: booking.court.name,
    },
  };
}
