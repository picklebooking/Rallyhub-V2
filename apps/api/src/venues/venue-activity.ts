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
import type { Venue } from '../generated/prisma/client';
import {
  bookingRulesFromRecord,
  formatHhMm,
  WEEKDAY_KEYS,
  type BookingSettingsRecord,
} from '../court-book/booking-rules';

type VenueSubject = Pick<Venue, 'id' | 'tenantId' | 'name' | 'timezone'>;

/** Subject + snapshot fields every venue-scoped entry carries. */
export function venueSubject(
  venue: VenueSubject,
): Pick<
  ActivityEntryInput,
  | 'tenantId'
  | 'venueId'
  | 'entityType'
  | 'entityId'
  | 'entityLabel'
  | 'metadata'
> {
  return {
    tenantId: venue.tenantId,
    venueId: venue.id,
    entityType: 'Venue',
    entityId: venue.id,
    entityLabel: venue.name,
    metadata: { venueName: venue.name, venueTimezone: venue.timezone },
  };
}

const PROFILE_FIELDS = [
  'name',
  'slug',
  'address',
  'city',
  'state',
  'zipCode',
  'country',
  'timezone',
  'phone',
  'email',
  'website',
  'description',
  'courtSetting',
  'amenities',
  'latitude',
  'longitude',
  'facebookUrl',
  'instagramUrl',
  'hasLogo',
  'hasCoverImage',
] as const;

function profile(venue: Venue | null) {
  if (!venue) return null;
  return {
    name: venue.name,
    slug: venue.slug,
    address: venue.address,
    city: venue.city,
    state: venue.state,
    zipCode: venue.zipCode,
    country: venue.country,
    timezone: venue.timezone,
    // Compared raw, masked before it leaves this module.
    phone: venue.phone,
    email: venue.email,
    website: venue.website,
    description: truncateText(venue.description),
    courtSetting: venue.courtSetting,
    amenities: venue.amenities,
    latitude: venue.latitude === null ? null : Number(venue.latitude),
    longitude: venue.longitude === null ? null : Number(venue.longitude),
    facebookUrl: venue.facebookUrl,
    instagramUrl: venue.instagramUrl,
    // Storage keys never go in the log; the image actions record the change.
    hasLogo: venue.logo !== null,
    hasCoverImage: venue.coverImage !== null,
  };
}

/** Details-change entry: only fields whose value really changed. */
export function venueUpdatedEntry(
  before: Venue,
  after: Venue,
): ActivityEntryInput {
  const diff = changedFields(profile(before), profile(after), PROFILE_FIELDS);
  for (const side of [diff.before, diff.after]) {
    if (side && Object.hasOwn(side, 'phone'))
      side.phone = maskPhone(side.phone as string | null);
  }
  return {
    ...venueSubject(after),
    action: 'VENUE_UPDATED',
    summary: ACTION_LABEL.VENUE_UPDATED,
    ...diff,
  };
}

export function venueCreatedEntry(venue: Venue): ActivityEntryInput {
  return {
    ...venueSubject(venue),
    action: 'VENUE_CREATED',
    summary: ACTION_LABEL.VENUE_CREATED,
    after: {
      name: venue.name,
      slug: venue.slug,
      city: venue.city,
      timezone: venue.timezone,
      courtSetting: venue.courtSetting,
    },
  };
}

export function venueDeletedEntry(venue: Venue): ActivityEntryInput {
  return {
    ...venueSubject(venue),
    action: 'VENUE_DELETED',
    summary: ACTION_LABEL.VENUE_DELETED,
    before: { name: venue.name, slug: venue.slug, status: venue.status },
  };
}

export function venueImageEntry(
  action: 'VENUE_IMAGE_UPDATED' | 'VENUE_IMAGE_REMOVED',
  kind: 'cover' | 'logo',
  before: Venue,
  after: Venue,
): ActivityEntryInput {
  const field = kind === 'cover' ? 'coverImage' : 'logo';
  const label = kind === 'cover' ? 'cover image' : 'logo';
  const had = before[field] !== null;
  const has = after[field] !== null;
  const unchanged = action === 'VENUE_IMAGE_REMOVED' && !had;
  return {
    ...venueSubject(after),
    action,
    summary: `Venue ${label} ${action === 'VENUE_IMAGE_UPDATED' ? 'updated' : 'removed'}`,
    before: unchanged
      ? null
      : { [kind === 'cover' ? 'hasCoverImage' : 'hasLogo']: had },
    after: unchanged
      ? null
      : { [kind === 'cover' ? 'hasCoverImage' : 'hasLogo']: has },
  };
}

/** Flat, readable view of booking rules so the diff names each changed day. */
export function bookingRulesSnapshot(
  record: BookingSettingsRecord | null,
): Record<string, string | number> {
  const rules = bookingRulesFromRecord(record);
  const days = Object.fromEntries(
    WEEKDAY_KEYS.map((day) => {
      const window = rules.weeklyWindows[day];
      const text =
        window === null
          ? 'Closed'
          : window.isOpen24Hours
            ? 'Open 24 hours'
            : `${formatHhMm(window.opensAtMinute)} to ${formatHhMm(window.closesAtMinute)}`;
      return [`${day}Hours`, text];
    }),
  );
  return {
    minDurationHours: rules.minDurationHours,
    maxDurationHours: rules.maxDurationHours,
    horizonDays: rules.horizonDays,
    startAlignment: rules.startAlignment,
    ...days,
  };
}

const BOOKING_FIELDS = [
  'minDurationHours',
  'maxDurationHours',
  'horizonDays',
  'startAlignment',
  ...WEEKDAY_KEYS.map((day) => `${day}Hours` as const),
] as const;

export function bookingSettingsEntry(
  action: Extract<
    ActivityAction,
    'BOOKING_SETTINGS_UPDATED' | 'BOOKING_SETTINGS_RESET'
  >,
  venue: VenueSubject,
  before: BookingSettingsRecord | null,
  after: BookingSettingsRecord | null,
): ActivityEntryInput {
  return {
    ...venueSubject(venue),
    action,
    summary: ACTION_LABEL[action],
    ...changedFields(
      bookingRulesSnapshot(before),
      bookingRulesSnapshot(after),
      BOOKING_FIELDS,
    ),
  };
}
