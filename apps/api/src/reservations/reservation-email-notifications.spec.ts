import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import type { MailService } from '../mail/mail.service';
import { ReservationEmailNotifications } from './reservation-email-notifications';
import type { ReservationRecord } from './reservations.repository';

describe('ReservationEmailNotifications', () => {
  const mail = { send: jest.fn<MailService['send']>() };
  let warn: jest.SpiedFunction<Logger['warn']>;
  let error: jest.SpiedFunction<Logger['error']>;
  let notifications: ReservationEmailNotifications;

  const record = (overrides: Partial<ReservationRecord> = {}) =>
    ({
      id: 'reservation-id',
      reference: 'RH-123',
      status: 'AWAITING_PAYMENT',
      total: { toFixed: () => '800.00' },
      holdExpiresAt: new Date('2026-11-29T04:30:00.000Z'),
      rejectionReason: null,
      user: { id: 'user-id', name: 'Player', email: 'player@example.test' },
      venue: {
        id: 'venue-id',
        tenantId: 'tenant-id',
        slug: 'club',
        timezone: 'Asia/Manila',
        name: 'Baseline Club',
        phone: null,
        email: 'venue@example.test',
        paymentQrKey: null,
      },
      bookings: [
        {
          courtId: 'court-id',
          referenceId: 'RH-123',
          bookDate: new Date('2026-11-29T03:00:00.000Z'),
          court: { name: 'Court 1' },
        },
      ],
      schedules: [
        {
          courtId: 'court-id',
          referenceId: 'RH-123',
          bookedDate: new Date('2026-11-29T03:00:00.000Z'),
          dateTimeVacant: new Date('2026-11-29T04:00:00.000Z'),
        },
      ],
      ...overrides,
    }) as unknown as ReservationRecord;

  beforeEach(() => {
    jest.clearAllMocks();
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    mail.send.mockResolvedValue({ status: 'sent' });
    notifications = new ReservationEmailNotifications(mail as never);
  });
  afterEach(() => jest.restoreAllMocks());

  it('sends reservation received to the player', async () => {
    await notifications.created(record());
    expect(mail.send).toHaveBeenCalledTimes(1);
    const sent = mail.send.mock.calls[0]?.[0];
    expect(sent?.to).toBe('player@example.test');
    expect(sent?.venue?.name).toBe('Baseline Club');
    expect(sent?.subject).toContain('RH-123');
    expect(sent?.text).toContain('Baseline Club');
  });

  it('sends payment submitted to the venue', async () => {
    await notifications.paymentSubmitted(record());
    expect(mail.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'venue@example.test' }),
    );
  });

  it.each([
    ['confirmed', 'CONFIRMED'],
    ['rejected', 'CANCELLED'],
  ] as const)('sends the %s email to the player', async (event, status) => {
    await notifications[event](
      record({ status, rejectionReason: 'Payment not found' }),
    );
    expect(mail.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'player@example.test' }),
    );
  });

  it('skips and logs payment submission when the venue has no email', async () => {
    await notifications.paymentSubmitted(
      record({ venue: { ...record().venue, email: null } }),
    );
    expect(mail.send).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
  });

  it('swallows transport failures', async () => {
    mail.send.mockRejectedValue(new Error('provider failure'));
    await expect(notifications.created(record())).resolves.toBeUndefined();
    expect(error).toHaveBeenCalled();
  });
});
