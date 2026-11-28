import {
  blockingScheduleWhere,
  occupiedOverlapWhere,
} from './court-book.repository';

describe('blockingScheduleWhere', () => {
  const now = new Date('2026-11-29T00:00:00Z');

  it('legacy rows with null reservation block', () => {
    expect(blockingScheduleWhere(now).isVacant).toBe(false);
    expect(blockingScheduleWhere(now).OR).toContainEqual({
      reservationId: null,
    });
  });

  it('AWAITING_PAYMENT with future hold blocks', () => {
    expect(blockingScheduleWhere(now).OR).toContainEqual({
      reservation: {
        is: { status: 'AWAITING_PAYMENT', holdExpiresAt: { gt: now } },
      },
    });
  });

  it('AWAITING_PAYMENT with expired hold does not block', () => {
    const branches = blockingScheduleWhere(now).OR;
    expect(branches).toHaveLength(3);
    expect(branches).not.toContainEqual({
      reservation: { is: { status: 'AWAITING_PAYMENT' } },
    });
    expect(branches).toContainEqual({
      reservation: {
        is: { status: 'AWAITING_PAYMENT', holdExpiresAt: { gt: now } },
      },
    });
  });

  it.each(['PAYMENT_SUBMITTED', 'CONFIRMED'] as const)(
    '%s blocks with no expiry',
    () => {
      expect(blockingScheduleWhere(now).OR).toContainEqual({
        reservation: {
          is: { status: { in: ['PAYMENT_SUBMITTED', 'CONFIRMED'] } },
        },
      });
    },
  );

  it('CANCELLED and EXPIRED do not block', () => {
    expect(blockingScheduleWhere(now)).toEqual({
      isVacant: false,
      OR: [
        { reservationId: null },
        {
          reservation: {
            is: { status: { in: ['PAYMENT_SUBMITTED', 'CONFIRMED'] } },
          },
        },
        {
          reservation: {
            is: { status: 'AWAITING_PAYMENT', holdExpiresAt: { gt: now } },
          },
        },
      ],
    });
  });
});

describe('occupiedOverlapWhere', () => {
  it('composes the blocking rule with a half-open interval and court scope', () => {
    const now = new Date('2026-11-29T00:00:00Z');
    const start = new Date(+now + 3_600_000);
    const end = new Date(+start + 3_600_000);
    expect(occupiedOverlapWhere('court', start, end, now)).toEqual({
      courtId: 'court',
      bookedDate: { lt: end },
      dateTimeVacant: { gt: start },
      ...blockingScheduleWhere(now),
    });
  });
});
