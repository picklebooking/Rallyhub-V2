import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  ListPublicVenuesResponse,
  PublicVenueResponse,
  TodayAvailabilitySummary,
  VenueAvailabilityResponse,
} from '@workspace/shared';
import {
  bookingRulesFromRecord,
  isValidTimeZone,
  localParts,
  shiftDate,
  toInstant,
  type LocalDate,
} from '../court-book/booking-rules';
import {
  availabilityWindow,
  computeDayAvailability,
  countOpenHours,
} from './availability';
import { PublicRepository, type PublicVenueRecord } from './public.repository';
import { toPublicVenue, toPublicVenueListItem } from './public-venue.mapper';
import { StorageService } from '../storage/storage.service';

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
  constructor(
    private readonly repository: PublicRepository,
    private readonly storage: StorageService,
  ) {}

  private async coverUrl(value: string | null): Promise<string | null> {
    if (!value?.startsWith('venues/')) return value;
    try {
      return await this.storage.publicUrl(value);
    } catch {
      // A missing photo must never take the marketplace down.
      return null;
    }
  }

  private shareImage(value: string | null): string | null {
    if (!value) return null;
    try {
      return value.startsWith('venues/')
        ? this.storage.permanentUrl(value)
        : value.startsWith('https://')
          ? value
          : null;
    } catch {
      return null;
    }
  }

  async list(): Promise<ListPublicVenuesResponse> {
    const now = new Date();
    // Match detail(): legacy invalid timezones must not break the marketplace.
    const venues = (await this.repository.listVenues()).filter((venue) =>
      isValidTimeZone(venue.timezone),
    );
    return {
      venues: await Promise.all(
        venues.map(async (venue) => ({
          ...toPublicVenueListItem(
            venue,
            await this.todayAvailability(venue, now),
          ),
          coverImage: await this.coverUrl(venue.coverImage),
          logo: await this.coverUrl(venue.logo),
        })),
      ),
    };
  }

  private async todayAvailability(
    venue: PublicVenueRecord,
    now: Date,
  ): Promise<TodayAvailabilitySummary> {
    const today = localParts(now, venue.timezone);
    const rules = bookingRulesFromRecord(venue.bookingSettings);
    const window = availabilityWindow(today, rules);
    const occupancyWindow = availabilityWindow(today, rules, true);
    const occupied = window
      ? await this.repository.occupancy(
          venue.id,
          toInstant(today, window.startMinute, venue.timezone),
          toInstant(today, occupancyWindow!.endMinute, venue.timezone),
          now,
        )
      : [];
    const courts = computeDayAvailability({
      date: today,
      timezone: venue.timezone,
      window: occupancyWindow,
      now,
      rules,
      courts: venue.courts,
      occupied,
      rates: toPublicVenue(venue),
    }).map((court) =>
      court.slots.filter(
        (slot) =>
          slot.state === 'available' &&
          slot.startMinute < (window?.endMinute ?? 0),
      ),
    );
    const slots = courts.flat();
    const starts = [...new Set(slots.map((slot) => slot.start))].sort();
    return {
      openSlotCount: courts.reduce(
        (total, slots) =>
          total + countOpenHours(slots.map((slot) => slot.startMinute)),
        0,
      ),
      openStartCount: starts.length,
      starts: starts.slice(0, 3),
    };
  }

  async detail(slug: string): Promise<PublicVenueResponse> {
    const venue = await this.load(slug);
    return {
      ...toPublicVenue(venue),
      coverImage: await this.coverUrl(venue.coverImage),
      shareImage: this.shareImage(venue.coverImage),
      logo: await this.coverUrl(venue.logo),
      courts: venue.courts,
    };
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
    const window = availabilityWindow(date, rules, true);
    const occupied = window
      ? await this.repository.occupancy(
          venue.id,
          toInstant(date, window.startMinute, venue.timezone),
          toInstant(date, window.endMinute, venue.timezone),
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
        window,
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
