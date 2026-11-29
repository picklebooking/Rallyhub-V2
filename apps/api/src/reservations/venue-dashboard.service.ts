import { Injectable, NotFoundException } from '@nestjs/common';
import type { VenueDashboardResponse } from '@workspace/shared';
import type { Weekday } from '../generated/prisma/client';
import { AuthorizationService } from '../authorization/authorization.service';
import {
  localParts,
  shiftDate,
  weekday,
  type LocalDate,
} from '../court-book/booking-rules';
import { ReservationsRepository } from './reservations.repository';
import {
  buildCourtBlocks,
  dayWindow,
  buildKpis,
  buildRevenueByDay,
  type DashboardItem,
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

    const items: DashboardItem[] = schedules.flatMap((schedule) => {
      const reservation = schedule.reservation;
      if (!reservation) return [];
      const booking = reservation.bookings.find(
        (candidate) =>
          candidate.courtId === schedule.courtId &&
          candidate.referenceId === schedule.referenceId,
      );
      return [
        {
          reservationId: reservation.id,
          reference: reservation.reference,
          status: reservation.status,
          courtId: schedule.courtId,
          start: schedule.bookedDate,
          end: schedule.dateTimeVacant,
          price: booking?.totalPrice?.toString() ?? '0.00',
          playerName: reservation.user?.name ?? null,
          holdExpiresAt: reservation.holdExpiresAt,
        },
      ];
    });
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
}
