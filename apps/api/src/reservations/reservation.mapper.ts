import type { ReservationResponse } from '@workspace/shared';
import type { ReservationRecord } from './reservations.repository';
import { lineSubtotal } from '../equipment/equipment.rules';

export function toReservationResponse(
  record: ReservationRecord,
): ReservationResponse {
  const { venue } = record;
  const game = record.bookings.find(
    (b) => b.isOpenPlay && b.openPlayJoinToken !== null,
  );
  return {
    id: record.id,
    reference: record.reference,
    status: record.status,
    venue: {
      id: venue.id,
      slug: venue.slug,
      timezone: venue.timezone,
      name: venue.name,
      phone: venue.phone,
      email: venue.email,
    },
    items: record.bookings.map((b) => {
      const schedule = record.schedules.find(
        (s) => s.courtId === b.courtId && s.referenceId === b.referenceId,
      );
      if (!schedule || b.totalPrice === null)
        throw new Error('Reservation item has no schedule or price');
      return {
        bookingId: b.id,
        courtId: b.courtId,
        courtName: b.court.name,
        start: schedule.bookedDate.toISOString(),
        end: schedule.dateTimeVacant.toISOString(),
        durationHours: schedule.hoursBooked,
        price: b.totalPrice.toFixed(2),
      };
    }),
    equipment: record.equipment.map((line) => ({
      equipmentId: line.equipmentId,
      name: line.nameSnapshot,
      unitPrice: line.unitPriceSnapshot.toFixed(2),
      quantity: line.quantity,
      subtotal: lineSubtotal(line.unitPriceSnapshot, line.quantity).toFixed(2),
    })),
    total: record.total.toFixed(2),
    holdExpiresAt: record.holdExpiresAt?.toISOString() ?? null,
    qrUrl: null,
    proof: {
      referenceNumber: record.proofReferenceNumber,
      hasReceipt: record.proofReceiptKey !== null,
    },
    rejectionReason: record.rejectionReason,
    submittedAt: record.submittedAt?.toISOString() ?? null,
    confirmedAt: record.confirmedAt?.toISOString() ?? null,
    openPlay: game?.openPlayJoinToken
      ? { bookingId: game.id, joinToken: game.openPlayJoinToken }
      : null,
  };
}
