import { Injectable, NotFoundException } from '@nestjs/common';
import type { VenueScheduleResponse } from '@workspace/shared';
import type { Weekday } from '../generated/prisma/client';
import { AuthorizationService } from '../authorization/authorization.service';
import { weekday } from '../court-book/booking-rules';
import { ReservationsRepository } from './reservations.repository';
import { dashboardItemsFromSchedules } from './venue-dashboard.mapper';
import {
  buildCourtBlocks,
  buildCancelledBlocks,
  dayWindow,
} from './venue-dashboard.rules';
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
    includeCancelled = false,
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
    const [schedules, closures, cancelledSchedules] = await Promise.all([
      this.repository.listDashboardSchedules(
        venueId,
        range.start,
        range.end,
        now,
      ),
      this.repository.listClosures(venueId, range.start, range.end),
      includeCancelled
        ? this.repository.listCancelledSchedules(
            venueId,
            range.start,
            range.end,
          )
        : Promise.resolve([]),
    ]);
    const items = dashboardItemsFromSchedules(schedules);
    const cancelled = dashboardItemsFromSchedules(cancelledSchedules);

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
        const window = dayWindow(date, venue.timezone);
        return {
          date: formatDate(date),
          openWindow,
          closures: closures
            .filter(
              (closure) =>
                closure.startsAt < window.end && closure.endsAt > window.start,
            )
            .map((closure) => ({
              id: closure.id,
              venueId: closure.venueId,
              scope: closure.scope,
              courtIds: closure.courtIds,
              reason: closure.reason,
              note: closure.note,
              localDate: closure.localDate,
              allDay: closure.allDay,
              startsAt: closure.startsAt.toISOString(),
              endsAt: closure.endsAt.toISOString(),
              createdById: closure.createdById,
              updatedById: closure.updatedById,
              createdAt: closure.createdAt.toISOString(),
              updatedAt: closure.updatedAt.toISOString(),
            })),
          courts: buildCourtBlocks(items, venue.courts, window, now).map(
            (court) =>
              includeCancelled
                ? {
                    ...court,
                    cancelledBlocks: buildCancelledBlocks(
                      cancelled,
                      court.courtId,
                      window,
                    ),
                  }
                : court,
          ),
        };
      }),
    };
  }
}
