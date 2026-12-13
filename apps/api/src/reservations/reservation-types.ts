import type { CreateReservationRequest } from '@workspace/shared';
import type { BookingRuleViolation } from '../court-book/booking-rules';

export const RESERVATION_HOLD_MINUTES = 30;
export const MAX_ACTIVE_HOLDS_PER_USER = 3;
export type CreateReservationArgs = CreateReservationRequest & {
  venueId: string;
  owner: { id: string; email: string };
  now: Date;
  reference: string;
  joinToken: string | null;
};
export type CreateReservationOutcome =
  | { kind: 'CREATED'; reservationId: string }
  | { kind: 'BOOKINGS_PAUSED' }
  | { kind: 'VENUE_NOT_READY' }
  | { kind: 'TOO_MANY_HOLDS' }
  | { kind: 'COURT_NOT_BOOKABLE'; courtId: string }
  | { kind: 'SLOT_TAKEN'; courtId: string; start: string }
  | { kind: 'RULE_VIOLATION'; code: BookingRuleViolation; courtId: string }
  | { kind: 'EQUIPMENT_UNAVAILABLE'; equipmentId: string }
  | { kind: 'EQUIPMENT_DISABLED' }
  | { kind: 'BUSY' };

/** Throw rejections so every lock write rolls back with the rejected cart. */
export class ReservationRejected extends Error {
  constructor(
    readonly outcome: Exclude<
      CreateReservationOutcome,
      { kind: 'CREATED' | 'BUSY' }
    >,
  ) {
    super(outcome.kind);
  }
}

export type CreateManualArgs = {
  venueId: string;
  courtId: string;
  start: string;
  durationHours: number;
  guestName: string;
  guestPhone: string | null;
  paidAtCounter: boolean;
  actorId: string;
  reference: string;
  now: Date;
};
