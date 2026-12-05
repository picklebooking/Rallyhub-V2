import type { ActivityEntryInput } from '../activity-log/activity-log.types';
import {
  changedFields,
  maskPhone,
  truncateText,
} from '../activity-log/activity-log.redact';
import type { ReservationRecord } from './reservations.repository';

export function reservationActivitySubject(record: ReservationRecord) {
  return {
    tenantId: record.venue.tenantId,
    venueId: record.venueId,
    entityType: 'Reservation',
    entityId: record.id,
    entityLabel: record.reference,
    metadata: {
      venueName: record.venue.name,
      venueTimezone: record.venue.timezone,
    },
  };
}

export function manualReservationActivity(
  record: ReservationRecord,
): ActivityEntryInput {
  return {
    ...reservationActivitySubject(record),
    action: 'RESERVATION_MANUAL_CREATED',
    summary: 'Manual reservation created',
    after: {
      courts: record.bookings.map((b) => b.court.name),
      start: new Date(
        Math.min(...record.schedules.map((s) => +s.bookedDate)),
      ).toISOString(),
      end: new Date(
        Math.max(...record.schedules.map((s) => +s.dateTimeVacant)),
      ).toISOString(),
      total: record.total.toFixed(2),
      guestName: truncateText(record.guestName),
      guestPhone: maskPhone(record.guestPhone),
      paidAtCounter: record.bookings.every((b) => b.isPaid),
    },
  };
}

export function paymentDecisionActivity(
  before: ReservationRecord,
  after: ReservationRecord,
  action: 'confirm' | 'reject',
): ActivityEntryInput {
  const snapshot = (r: ReservationRecord) => ({
    status: r.status,
    confirmedAt: r.confirmedAt,
    rejectedAt: r.rejectedAt,
    holdExpiresAt: r.holdExpiresAt,
    rejectionReason: truncateText(r.rejectionReason),
    resolvedById: r.resolvedById,
  });
  return {
    ...reservationActivitySubject(after),
    action: action === 'confirm' ? 'PAYMENT_CONFIRMED' : 'PAYMENT_REJECTED',
    summary: action === 'confirm' ? 'Payment confirmed' : 'Payment rejected',
    ...changedFields(snapshot(before), snapshot(after), [
      'status',
      'confirmedAt',
      'rejectedAt',
      'holdExpiresAt',
      'rejectionReason',
      'resolvedById',
    ]),
  };
}
