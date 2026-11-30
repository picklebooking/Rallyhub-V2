import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  VenueDashboardResponse,
  VenuePulseResponse,
} from '@workspace/shared';
import type { Weekday } from '../generated/prisma/client';
import { AuthorizationService } from '../authorization/authorization.service';
import {
  localParts,
  shiftDate,
  weekday,
  type LocalDate,
} from '../court-book/booking-rules';
import { ReservationsRepository } from './reservations.repository';
import { dashboardItemsFromSchedules } from './venue-dashboard.mapper';
import {
  buildCourtBlocks,
  dayWindow,
  buildKpis,
  buildPulse,
  buildRevenueByDay,
} from './venue-dashboard.rules';

function parseLocalDate(value: string): LocalDate {
  const [year, month, day] = value.split('-').map(Number);
  return { year, month, day };
}

function formatLocalDate(date: LocalDate): string {
  return `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

@Injectable()
export class VenueDashboardService {
  constructor(
    private readonly repository: ReservationsRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  async getDashboard(
    venueId: string,
    userId: string,
    dateInput?: string,
  ): Promise<VenueDashboardResponse> {
    const venue = await this.repository.findDashboardVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      userId,
      venue.tenantId,
      venue.id,
    );

    const now = new Date();
    const localNow = localParts(now, venue.timezone);
    const date = dateInput
      ? parseLocalDate(dateInput)
      : { year: localNow.year, month: localNow.month, day: localNow.day };
    const day = dayWindow(date, venue.timezone);
    // The comparison KPI needs date-7; chart revenue needs date-6 through date.
    const queryStart = dayWindow(shiftDate(date, -7), venue.timezone).start;
    const queryEnd = dayWindow(shiftDate(date, 1), venue.timezone).start;
    const [schedules, pendingSubmittedAt] = await Promise.all([
      this.repository.listDashboardSchedules(
        venueId,
        queryStart,
        queryEnd,
        now,
      ),
      this.repository.listPaymentSubmittedAt(venueId),
    ]);

    const items = dashboardItemsFromSchedules(schedules);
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
      date: formatLocalDate(date),
      timezone: venue.timezone,
      openWindow,
      kpis: buildKpis({
        items,
        courts: venue.courts.map(({ id, status }) => ({ id, status })),
        window: openWindow,
        day,
        date,
        timezone: venue.timezone,
        now,
        pendingSubmittedAt,
      }),
      courts: buildCourtBlocks(items, venue.courts, day, now),
      revenueByDay: buildRevenueByDay(items, date, venue.timezone, 7),
    };
  }

  async getPulse(venueId: string, userId: string): Promise<VenuePulseResponse> {
    const venue = await this.repository.findDashboardVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanManageVenue(
      userId,
      venue.tenantId,
      venue.id,
    );

    const now = new Date();
    const local = localParts(now, venue.timezone);
    const today = { year: local.year, month: local.month, day: local.day };
    const thisMonthStart = { ...today, day: 1 };
    const lastMonthStart = shiftDate(thisMonthStart, -1);
    const firstOfLastMonth = { ...lastMonthStart, day: 1 };
    const firstOfNextMonth = shiftDate(
      {
        ...thisMonthStart,
        day: new Date(Date.UTC(today.year, today.month, 0)).getUTCDate(),
      },
      1,
    );
    const schedules = await this.repository.listDashboardSchedules(
      venueId,
      dayWindow(firstOfLastMonth, venue.timezone).start,
      dayWindow(firstOfNextMonth, venue.timezone).start,
      now,
    );
    return {
      date: formatLocalDate(today),
      timezone: venue.timezone,
      ...buildPulse({
        items: dashboardItemsFromSchedules(schedules),
        today,
        timezone: venue.timezone,
        now,
      }),
    };
  }
}
