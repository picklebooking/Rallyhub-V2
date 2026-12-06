import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  VenueBookingSettingsResponse,
  WeeklyHours,
} from '@workspace/shared';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AuthorizationService } from '../authorization/authorization.service';
import type {
  BookingRules,
  BookingSettingsRecord,
  WeeklyWindows,
} from '../court-book/booking-rules';
import {
  bookingRulesFromRecord,
  formatHhMm,
  parseHhMm,
  validateBookingSettings,
  WEEKDAY_KEYS,
} from '../court-book/booking-rules';
import type { Venue } from '../generated/prisma/client';
import type { PutVenueBookingSettingsDto } from './dto';
import { VenuesRepository } from './venues.repository';
import { VenueBookingSettingsRepository } from './venue-booking-settings.repository';
import { bookingSettingsEntry } from './venue-activity';

@Injectable()
export class VenueBookingSettingsService {
  constructor(
    private readonly venues: VenuesRepository,
    private readonly settings: VenueBookingSettingsRepository,
    private readonly authorization: AuthorizationService,
    private readonly activity: ActivityLogService,
  ) {}

  async get(
    actorId: string,
    venueId: string,
  ): Promise<VenueBookingSettingsResponse> {
    const venue = await this.requireVenue(venueId);
    await this.authorization.assertCanManageVenue(
      actorId,
      venue.tenantId,
      venue.id,
    );
    return this.toResponse(venue, await this.settings.findByVenueId(venueId));
  }

  async put(
    actorId: string,
    venueId: string,
    dto: PutVenueBookingSettingsDto,
  ): Promise<VenueBookingSettingsResponse> {
    const venue = await this.requireVenue(venueId);
    await this.authorization.assertCanManageVenue(
      actorId,
      venue.tenantId,
      venue.id,
    );
    const hasLegacyHours = WEEKDAY_KEYS.some((day) => {
      const hours = dto.weeklyHours[day];
      return (
        hours?.isOpen24Hours &&
        hours.opensAt === hours.closesAt &&
        hours.opensAt !== '00:00'
      );
    });
    const savedWindows = hasLegacyHours
      ? bookingRulesFromRecord(await this.settings.findByVenueId(venueId))
          .weeklyWindows
      : undefined;
    const weeklyWindows = Object.fromEntries(
      WEEKDAY_KEYS.map((day) => {
        const hours = dto.weeklyHours[day];
        if (hours === null) return [day, null];
        const saved = savedWindows?.[day];
        if (
          hours.isOpen24Hours &&
          saved?.isOpen24Hours &&
          hours.opensAt === formatHhMm(saved.opensAtMinute) &&
          hours.closesAt === formatHhMm(saved.closesAtMinute)
        )
          return [day, saved];
        // DTO validation guarantees both times match HH:mm before this conversion.
        return [
          day,
          {
            opensAtMinute: parseHhMm(
              hours.isOpen24Hours ? '00:00' : hours.opensAt,
            )!,
            closesAtMinute: parseHhMm(
              hours.isOpen24Hours ? '00:00' : hours.closesAt,
            )!,
            isOpen24Hours: hours.isOpen24Hours ?? false,
          },
        ];
      }),
    ) as WeeklyWindows;
    const { minDurationHours, maxDurationHours, horizonDays, startAlignment } =
      dto;
    const rules: BookingRules = {
      minDurationHours,
      maxDurationHours,
      horizonDays,
      startAlignment,
      weeklyWindows,
    };
    const error = validateBookingSettings(rules);
    if (error !== null) throw new BadRequestException(error);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    return this.toResponse(
      venue,
      await this.settings.replace(venueId, rules, actor, ({ before, after }) =>
        bookingSettingsEntry('BOOKING_SETTINGS_UPDATED', venue, before, after),
      ),
    );
  }

  async remove(actorId: string, venueId: string): Promise<void> {
    const venue = await this.requireVenue(venueId);
    await this.authorization.assertCanManageVenue(
      actorId,
      venue.tenantId,
      venue.id,
    );
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    await this.settings.deleteByVenueId(venueId, actor, ({ before }) =>
      bookingSettingsEntry('BOOKING_SETTINGS_RESET', venue, before, null),
    );
  }

  private async requireVenue(venueId: string): Promise<Venue> {
    const venue = await this.venues.findById(venueId);
    if (!venue)
      throw new NotFoundException(`Venue with id "${venueId}" not found`);
    return venue;
  }

  private toResponse(
    venue: Venue,
    record: BookingSettingsRecord | null,
  ): VenueBookingSettingsResponse {
    const {
      weeklyWindows,
      minDurationHours,
      maxDurationHours,
      horizonDays,
      startAlignment,
    } = bookingRulesFromRecord(record);
    const weeklyHours = Object.fromEntries(
      WEEKDAY_KEYS.map((day) => {
        const window = weeklyWindows[day];
        return [
          day,
          window === null
            ? null
            : {
                opensAt: formatHhMm(window.opensAtMinute),
                closesAt: formatHhMm(window.closesAtMinute),
                ...(window.isOpen24Hours ? { isOpen24Hours: true } : {}),
              },
        ];
      }),
    ) as WeeklyHours;
    return {
      venueId: venue.id,
      timezone: venue.timezone,
      isDefault: record === null,
      minDurationHours,
      maxDurationHours,
      horizonDays,
      startAlignment,
      weeklyHours,
    };
  }
}
