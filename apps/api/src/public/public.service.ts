import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  ListPublicVenuesResponse,
  PublicVenueResponse,
  VenueAvailabilityResponse,
} from '@workspace/shared';
import {
  bookingRulesFromRecord,
  isValidTimeZone,
  localParts,
  shiftDate,
  toInstant,
  weekday,
  type LocalDate,
} from '../court-book/booking-rules';
import { computeDayAvailability } from './availability';
import { PublicRepository, type PublicVenueRecord } from './public.repository';
import { toPublicVenue } from './public-venue.mapper';

function dateValue(d: LocalDate): number {
  return Date.UTC(d.year, d.month - 1, d.day);
}
function isoDate(d: LocalDate): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}
function parseDate(value: string): LocalDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new BadRequestException('Use a date in YYYY-MM-DD format');
  const [year, month, day] = value.split('-').map(Number) as [
    number,
    number,
    number,
  ];
  const parsed = { year, month, day };
  const check = new Date(dateValue(parsed));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  )
    throw new BadRequestException('Invalid calendar date');
  return parsed;
}

@Injectable()
export class PublicService {
  constructor(private readonly repository: PublicRepository) {}

  async list(): Promise<ListPublicVenuesResponse> {
    return { venues: (await this.repository.listVenues()).map(toPublicVenue) };
  }

  async detail(slug: string): Promise<PublicVenueResponse> {
    const venue = await this.load(slug);
    return { ...toPublicVenue(venue), courts: venue.courts };
  }

  async availability(
    slug: string,
    value?: string,
  ): Promise<VenueAvailabilityResponse> {
    const venue = await this.load(slug);
    const now = new Date();
    const today = localParts(now, venue.timezone);
    const date = value === undefined ? today : parseDate(value);
    const rules = bookingRulesFromRecord(venue.bookingSettings);
    if (dateValue(date) > dateValue(shiftDate(today, rules.horizonDays + 1)))
      throw new BadRequestException('Date is outside the booking horizon');
    const window = rules.weeklyWindows[weekday(date)];
    const occupied = window
      ? await this.repository.occupancy(
          venue.id,
          toInstant(date, window.opensAtMinute, venue.timezone),
          toInstant(
            shiftDate(
              date,
              window.closesAtMinute <= window.opensAtMinute ? 1 : 0,
            ),
            window.closesAtMinute,
            venue.timezone,
          ),
          now,
        )
      : [];
    const publicVenue = toPublicVenue(venue);
    return {
      venueId: venue.id,
      slug,
      date: isoDate(date),
      timezone: venue.timezone,
      bookingReady: publicVenue.bookingReady,
      courts: computeDayAvailability({
        date,
        timezone: venue.timezone,
        now,
        rules,
        courts: venue.courts,
        occupied,
        rates: publicVenue,
      }),
    };
  }

  private async load(slug: string): Promise<PublicVenueRecord> {
    const venue = await this.repository.findVenue(slug);
    if (!venue || !isValidTimeZone(venue.timezone))
      throw new NotFoundException('Venue not found');
    return venue;
  }
}
