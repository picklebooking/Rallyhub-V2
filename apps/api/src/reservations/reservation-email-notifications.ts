import { Injectable, Logger } from '@nestjs/common';
import { MailService } from '../mail/mail.service';
import {
  paymentSubmittedVenueEmail,
  reservationConfirmedEmail,
  reservationReceivedEmail,
  reservationRejectedEmail,
} from '../mail/templates';
import type { ReservationEmailContext } from '../mail/templates/types';
import type { ReservationRecord } from './reservations.repository';

@Injectable()
export class ReservationEmailNotifications {
  private readonly logger = new Logger(ReservationEmailNotifications.name);

  constructor(private readonly mail: MailService) {}

  created(record: ReservationRecord): Promise<void> {
    return this.notify('reservation received', record, (context) => ({
      ...reservationReceivedEmail(context),
      to: record.user!.email,
      venue: { name: record.venue.name, email: record.venue.email },
    }));
  }

  paymentSubmitted(record: ReservationRecord): Promise<void> {
    if (!record.venue.email) {
      this.logger.warn('Skipping payment submitted email: venue has no email.');
      return Promise.resolve();
    }
    return this.notify('payment submitted', record, (context) => ({
      ...paymentSubmittedVenueEmail(context),
      to: record.venue.email!,
      venue: { name: record.venue.name, email: record.venue.email },
    }));
  }

  confirmed(record: ReservationRecord): Promise<void> {
    return this.notify('reservation confirmed', record, (context) => ({
      ...reservationConfirmedEmail(context),
      to: record.user!.email,
      venue: { name: record.venue.name, email: record.venue.email },
    }));
  }

  rejected(record: ReservationRecord): Promise<void> {
    return this.notify('reservation rejected', record, (context) => ({
      ...reservationRejectedEmail(context),
      to: record.user!.email,
      venue: { name: record.venue.name, email: record.venue.email },
    }));
  }

  private async notify(
    event: string,
    record: ReservationRecord,
    build: (
      context: ReservationEmailContext,
    ) => Parameters<MailService['send']>[0],
  ): Promise<void> {
    try {
      if (!record.user?.email) {
        this.logger.warn(`Skipping ${event} email: player has no email.`);
        return;
      }
      const result = await this.mail.send(build(this.context(record)));
      if (result.status === 'failed')
        this.logger.warn(`${event} email delivery failed.`);
    } catch {
      // Email is a best-effort side effect after the booking transaction.
      this.logger.error(`${event} email could not be prepared or sent.`);
    }
  }

  private context(record: ReservationRecord): ReservationEmailContext {
    const items = record.bookings.map((booking) => {
      const schedule = record.schedules.find(
        (row) =>
          row.courtId === booking.courtId &&
          row.referenceId === booking.referenceId,
      );
      if (!schedule)
        throw new Error('Reservation booking is missing its schedule.');
      return {
        court: booking.court.name,
        start: schedule.bookedDate,
        end: schedule.dateTimeVacant,
      };
    });
    return {
      playerName: record.user?.name ?? 'Player',
      venue: {
        name: record.venue.name,
        email: record.venue.email,
        phone: record.venue.phone,
      },
      reference: record.reference,
      items,
      total: record.total.toFixed(2),
      holdDeadline: record.holdExpiresAt,
      reason: record.rejectionReason,
      timezone: record.venue.timezone,
    };
  }
}
