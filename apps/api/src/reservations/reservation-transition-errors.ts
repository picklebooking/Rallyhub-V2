import { BadRequestException, ConflictException } from '@nestjs/common';
import type { ReservationErrorBody } from '@workspace/shared';
import { ErrorConstant } from '../constants/error-code.constant';
import type { MutationOutcome } from './reservation-transitions.repository';
import type { ReservationRecord } from './reservations.repository';

export function requireUpdatedReservation(
  outcome: MutationOutcome,
  record: ReservationRecord,
): ReservationRecord {
  if (outcome.kind === 'UPDATED') return outcome.record;
  if (outcome.kind === 'RULE_VIOLATION')
    throw new BadRequestException({
      statusCode: 400,
      code: 'RULE_VIOLATION',
      message: ErrorConstant.BOOKING_MESSAGES[outcome.code],
    } satisfies ReservationErrorBody);
  if (outcome.kind === 'NOT_BOOKABLE')
    throw new ConflictException({
      statusCode: 409,
      code: 'RULE_VIOLATION',
      message: ErrorConstant.BOOKING_MESSAGES.COURT_NOT_BOOKABLE,
    } satisfies ReservationErrorBody);
  throw new ConflictException({
    statusCode: 409,
    code: outcome.kind,
    message: ErrorConstant.RESERVATION_MESSAGES[outcome.kind],
    ...(outcome.kind === 'SLOT_TAKEN_AFTER_EXPIRY' ||
    outcome.kind === 'EQUIPMENT_UNAVAILABLE'
      ? {
          venue: {
            name: record.venue.name,
            phone: record.venue.phone,
            email: record.venue.email,
          },
        }
      : {}),
  } satisfies ReservationErrorBody);
}
