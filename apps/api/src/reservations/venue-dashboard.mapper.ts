import type { DashboardScheduleRecord } from './reservations.repository';
import type { DashboardItem } from './venue-dashboard.rules';

export function dashboardItemsFromSchedules(
  schedules: DashboardScheduleRecord[],
): DashboardItem[] {
  return schedules.flatMap((schedule) => {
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
        isVenueHosted: booking?.isVenueHosted ?? false,
        reference: reservation.reference,
        status: reservation.status,
        courtId: schedule.courtId,
        start: schedule.bookedDate,
        end: schedule.dateTimeVacant,
        price: booking?.totalPrice?.toString() ?? '0.00',
        playerName: reservation.user?.name ?? reservation.guestName ?? null,
        holdExpiresAt: reservation.holdExpiresAt,
      },
    ];
  });
}
