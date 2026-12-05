import { ActivityLogService } from '../activity-log/activity-log.service';
import type {
  ActivityActor,
  AuditBuilder,
} from '../activity-log/activity-log.types';
import type { ReservationStatus } from '@workspace/shared';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  INTERACTIVE_TX_OPTIONS,
  isRetryableTransactionError,
} from '../prisma/interactive-transaction';
import { occupiedOverlapWhere } from '../court-book/court-book.repository';
import { bookableCourtWhere } from '../courts/court-bookability';
import {
  bookingRulesFromRecord,
  evaluateBookingRules,
  isValidTimeZone,
  type BookingRuleViolation,
} from '../court-book/booking-rules';
import { lockCourts } from './reserve-in-tx';
import { ReservationRejected } from './reservation-types';
import {
  RESERVATION_INCLUDE,
  type ReservationRecord,
} from './reservations.repository';

export type ReservationMutation =
  | { kind: 'mark-paid' }
  | { kind: 'confirm'; actorId: string }
  | { kind: 'reject'; actorId: string; reason?: string }
  | { kind: 'proof'; referenceNumber?: string; receiptKey?: string };
export type MutationOutcome =
  | { kind: 'UPDATED'; record: ReservationRecord; oldReceiptKey: string | null }
  | {
      kind:
        | 'INVALID_TRANSITION'
        | 'SLOT_TAKEN_AFTER_EXPIRY'
        | 'BUSY'
        | 'NOT_BOOKABLE';
    }
  | { kind: 'RULE_VIOLATION'; code: BookingRuleViolation };
class TransitionRejected extends Error {
  constructor(readonly outcome: Exclude<MutationOutcome, { kind: 'UPDATED' }>) {
    super(outcome.kind);
  }
}

/** Both OR clauses must survive: SQL NULL legacy rows are never dropped. */
export function otherReservationOverlapWhere(
  courtId: string,
  start: Date,
  end: Date,
  now: Date,
  reservationId: string,
): Prisma.CourtScheduleWhereInput {
  return {
    AND: [
      occupiedOverlapWhere(courtId, start, end, now),
      {
        OR: [
          { reservationId: null },
          { reservationId: { not: reservationId } },
        ],
      },
    ],
  };
}

@Injectable()
export class ReservationTransitionsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}

  mutate(
    id: string,
    mutation: Extract<ReservationMutation, { kind: 'mark-paid' | 'proof' }>,
    expectedStatus?: ReservationStatus,
  ): Promise<MutationOutcome>;
  mutate(
    id: string,
    mutation: Extract<ReservationMutation, { kind: 'confirm' | 'reject' }>,
    expectedStatus: ReservationStatus | undefined,
    audit: {
      actor: ActivityActor;
      build: AuditBuilder<{
        before: ReservationRecord;
        after: ReservationRecord;
      }>;
    },
  ): Promise<MutationOutcome>;
  async mutate(
    id: string,
    mutation: ReservationMutation,
    expectedStatus?: ReservationStatus,
    audit?: {
      actor: ActivityActor;
      build: AuditBuilder<{
        before: ReservationRecord;
        after: ReservationRecord;
      }>;
    },
  ): Promise<MutationOutcome> {
    if ((mutation.kind === 'confirm' || mutation.kind === 'reject') && !audit)
      throw new Error('Staff payment mutations require an audit context');
    let auditFailed = false;
    try {
      return await this.prisma.db.$transaction(async (tx) => {
        // The immutable court set can be read before locking. Re-read state after locks.
        const original = await tx.reservation.findUniqueOrThrow({
          where: { id },
          include: { schedules: { select: { courtId: true } } },
        });
        await lockCourts(tx, {
          venueId: original.venueId,
          courtIds: original.schedules.map((s) => s.courtId),
          now: new Date(),
        });
        const current = await tx.reservation.findUniqueOrThrow({
          where: { id },
          include: RESERVATION_INCLUDE,
        });
        const now = new Date();
        // A staff action must not silently change meaning while it waits on a
        // competing confirmation/rejection; a deliberate later action can retry.
        if (expectedStatus !== undefined && current.status !== expectedStatus)
          throw new TransitionRejected({ kind: 'INVALID_TRANSITION' });
        const allowed =
          mutation.kind === 'mark-paid'
            ? ['AWAITING_PAYMENT', 'EXPIRED']
            : mutation.kind === 'confirm'
              ? ['AWAITING_PAYMENT', 'PAYMENT_SUBMITTED', 'EXPIRED']
              : mutation.kind === 'reject'
                ? ['AWAITING_PAYMENT', 'PAYMENT_SUBMITTED', 'CONFIRMED']
                : ['AWAITING_PAYMENT', 'PAYMENT_SUBMITTED'];
        if (!allowed.includes(current.status))
          throw new TransitionRejected({ kind: 'INVALID_TRANSITION' });
        if (mutation.kind === 'mark-paid' || mutation.kind === 'confirm')
          await this.recheck(
            tx,
            current,
            now,
            mutation.kind === 'confirm' &&
              current.status === 'PAYMENT_SUBMITTED',
          );
        const data: Prisma.ReservationUpdateManyMutationInput =
          mutation.kind === 'mark-paid'
            ? {
                status: 'PAYMENT_SUBMITTED',
                submittedAt: now,
                holdExpiresAt: null,
              }
            : mutation.kind === 'confirm'
              ? {
                  status: 'CONFIRMED',
                  confirmedAt: now,
                  resolvedById: mutation.actorId,
                  holdExpiresAt: null,
                }
              : mutation.kind === 'reject'
                ? {
                    status: 'CANCELLED',
                    rejectedAt: now,
                    rejectionReason: mutation.reason ?? null,
                    resolvedById: mutation.actorId,
                    holdExpiresAt: null,
                  }
                : {
                    ...(mutation.referenceNumber
                      ? { proofReferenceNumber: mutation.referenceNumber }
                      : {}),
                    ...(mutation.receiptKey
                      ? { proofReceiptKey: mutation.receiptKey }
                      : {}),
                  };
        const changed = await tx.reservation.updateMany({
          where: { id, status: current.status },
          data,
        });
        if (changed.count !== 1)
          throw new TransitionRejected({ kind: 'INVALID_TRANSITION' });
        if (mutation.kind === 'reject') {
          await tx.courtSchedule.updateMany({
            where: { reservationId: id },
            data: { isVacant: true, isActive: false },
          });
          await tx.courtBooking.updateMany({
            where: { reservationId: id },
            data: { isActive: false },
          });
        } else if (
          current.status === 'EXPIRED' &&
          (mutation.kind === 'mark-paid' || mutation.kind === 'confirm')
        ) {
          await tx.courtSchedule.updateMany({
            where: { reservationId: id },
            data: { isVacant: false, isActive: true },
          });
          await tx.courtBooking.updateMany({
            where: { reservationId: id },
            data: { isActive: true },
          });
        }
        const after = await tx.reservation.findUniqueOrThrow({
          where: { id },
          include: RESERVATION_INCLUDE,
        });
        if (audit) {
          try {
            await this.activity.record(
              tx,
              audit.actor,
              audit.build({ before: current, after }),
            );
          } catch (error) {
            auditFailed = true;
            throw error;
          }
        }
        return {
          kind: 'UPDATED',
          record: after,
          oldReceiptKey: current.proofReceiptKey,
        };
      }, INTERACTIVE_TX_OPTIONS);
    } catch (error: unknown) {
      if (auditFailed && !isRetryableTransactionError(error)) throw error;
      if (error instanceof TransitionRejected) return error.outcome;
      if (error instanceof ReservationRejected) return { kind: 'NOT_BOOKABLE' };
      if (isRetryableTransactionError(error)) return { kind: 'BUSY' };
      throw error;
    }
  }

  async expire(now: Date): Promise<number> {
    const result = await this.prisma.db.reservation.updateMany({
      where: { status: 'AWAITING_PAYMENT', holdExpiresAt: { lt: now } },
      data: { status: 'EXPIRED' },
    });
    return result.count;
  }

  private async recheck(
    tx: Prisma.TransactionClient,
    current: ReservationRecord,
    now: Date,
    paidConfirmation: boolean,
  ): Promise<void> {
    const courts = await tx.court.findMany({
      where: {
        id: { in: current.schedules.map((s) => s.courtId) },
        ...bookableCourtWhere(),
      },
      select: { id: true },
    });
    if (
      new Set(courts.map((c) => c.id)).size !==
      new Set(current.schedules.map((s) => s.courtId)).size
    )
      throw new TransitionRejected({ kind: 'NOT_BOOKABLE' });
    const venue = paidConfirmation
      ? null
      : await tx.venue.findUniqueOrThrow({
          where: { id: current.venueId },
          include: { bookingSettings: { include: { openingHours: true } } },
        });
    if (venue && !isValidTimeZone(venue.timezone))
      throw new TransitionRejected({ kind: 'NOT_BOOKABLE' });
    const rules = venue ? bookingRulesFromRecord(venue.bookingSettings) : null;
    for (const schedule of current.schedules) {
      // Payment already submitted: later verification must not invalidate the
      // paid booking because time passed or the venue edited its hours.
      if (venue && rules) {
        const code = evaluateBookingRules({
          start: schedule.bookedDate,
          durationHours: schedule.hoursBooked,
          timeZone: venue.timezone,
          now,
          rules,
        });
        if (code)
          throw new TransitionRejected({ kind: 'RULE_VIOLATION', code });
      }
      if (
        await tx.courtSchedule.count({
          where: otherReservationOverlapWhere(
            schedule.courtId,
            schedule.bookedDate,
            schedule.dateTimeVacant,
            now,
            current.id,
          ),
        })
      )
        throw new TransitionRejected({ kind: 'SLOT_TAKEN_AFTER_EXPIRY' });
      if (
        await tx.venueClosure.count({
          where: {
            venueId: current.venueId,
            removedAt: null,
            startsAt: { lt: schedule.dateTimeVacant },
            endsAt: { gt: schedule.bookedDate },
            OR: [
              { scope: 'VENUE' },
              { scope: 'COURTS', courtIds: { has: schedule.courtId } },
            ],
          },
        })
      )
        throw new TransitionRejected({ kind: 'NOT_BOOKABLE' });
    }
  }
}
