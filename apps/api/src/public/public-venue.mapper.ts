import type {
  PublicVenue,
  PublicVenueListItem,
  TodayAvailabilitySummary,
} from '@workspace/shared';
import { bookingRulesFromRecord } from '../court-book/booking-rules';
import type { PublicVenueRecord } from './public.repository';

export function toPublicVenue(venue: PublicVenueRecord): PublicVenue {
  const rules = bookingRulesFromRecord(venue.bookingSettings);
  return {
    id: venue.id,
    slug: venue.slug,
    name: venue.name,
    address: venue.address,
    city: venue.city,
    coverImage: venue.coverImage,
    logo: venue.logo,
    description: venue.description,
    courtSetting: venue.courtSetting,
    amenities: venue.amenities,
    latitude: venue.latitude === null ? null : Number(venue.latitude),
    longitude: venue.longitude === null ? null : Number(venue.longitude),
    facebookUrl: venue.facebookUrl,
    instagramUrl: venue.instagramUrl,
    phone: venue.phone,
    email: venue.email,
    timezone: venue.timezone,
    hourlyRate: venue.hourlyRate?.toFixed(2) ?? null,
    eveningRate: venue.eveningRate?.toFixed(2) ?? null,
    eveningStartsAtMinute: venue.eveningStartsAtMinute,
    bookingReady: venue.hourlyRate !== null && venue.paymentQrKey !== null,
    courtCount: venue.courts.length,
    minDurationHours: rules.minDurationHours,
    maxDurationHours: rules.maxDurationHours,
    horizonDays: rules.horizonDays,
  };
}

export function toPublicVenueListItem(
  venue: PublicVenueRecord,
  todayAvailability: TodayAvailabilitySummary,
): PublicVenueListItem {
  return { ...toPublicVenue(venue), todayAvailability };
}
