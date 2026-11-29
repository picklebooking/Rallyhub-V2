import { Injectable, NotFoundException } from '@nestjs/common';
import type { VenueScheduleResponse } from '@workspace/shared';
import type { Weekday } from '../generated/prisma/client';
import { AuthorizationService } from '../authorization/authorization.service';
import { weekday } from '../court-book/booking-rules';
import { ReservationsRepository } from './reservations.repository';
import { dashboardItemsFromSchedules } from './venue-dashboard.mapper';
import { buildCourtBlocks, dayWindow } from './venue-dashboard.rules';
import { resolveVenueDateRange } from './venue-date-range';

function formatDate(date: {
  year: number;
  month: number;
  day: number;
}): string {
  return `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

@Injectable()
export class VenueScheduleService {
  constructor(
    private readonly repository: ReservationsRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  async getRange(
    venueId: string,
    userId: string,
    from: string,
    to: string,
  ): Promise<VenueScheduleResponse> {
    const venue = await this.repository.findDashboardVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      userId,
      venue.tenantId,
      venue.id,
    );
    const range = resolveVenueDateRange(from, to, venue.timezone);
    const now = new Date();
    // Load all requested days in one venue-scoped schedule query.
    const schedules = await this.repository.listDashboardSchedules(
      venueId,
      range.start,
      range.end,
      now,
    );
    const items = dashboardItemsFromSchedules(schedules);

    return {
      timezone: venue.timezone,
      days: range.dates.map((date) => {
        const weekdayKey = weekday(date).toUpperCase() as Weekday;
        const venueWindow = venue.bookingSettings?.openingHours.find(
          (entry) => entry.weekday === weekdayKey,
        );
        const openWindow = venueWindow
          ? {
              startMinute: venueWindow.opensAtMinute,
              endMinute: venueWindow.closesAtMinute,
            }
          : null;
        return {
          date: formatDate(date),
          openWindow,
          courts: buildCourtBlocks(
            items,
            venue.courts,
            dayWindow(date, venue.timezone),
            now,
          ),
        };
      }),
    };
  }
}
