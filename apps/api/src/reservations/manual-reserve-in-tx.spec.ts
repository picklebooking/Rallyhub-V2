import { jest } from '@jest/globals';
import { Prisma } from '../generated/prisma/client';
import { lockAndReserveManual } from './reserve-in-tx';
import type { CreateManualArgs } from './reservation-types';

const now = new Date('2030-01-01T02:00:00Z');
const args: CreateManualArgs = {
  venueId: 'venue',
  courtId: 'court',
  start: '2030-01-01T03:00:00Z',
  durationHours: 1,
  actorId: 'manager',
  guestName: 'Guest',
  guestPhone: null,
  paidAtCounter: true,
  reference: 'REF',
  now,
};
function transaction() {
  const tx = {
    court: {
      updateMany: jest
        .fn<() => Promise<{ count: number }>>()
        .mockResolvedValue({ count: 1 }),
      findFirst: jest
        .fn<() => Promise<{ id: string }>>()
        .mockResolvedValue({ id: 'court' }),
    },
    venue: {
      findUniqueOrThrow: jest
        .fn<() => Promise<unknown>>()
        .mockResolvedValue({
          id: 'venue',
          timezone: 'Asia/Manila',
          hourlyRate: new Prisma.Decimal('800'),
          eveningRate: null,
          eveningStartsAtMinute: 1080,
          bookingSettings: null,
        }),
    },
    courtSchedule: {
      count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
      create: jest.fn<() => Promise<unknown>>().mockResolvedValue({}),
    },
    venueClosure: {
      count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
    },
    reservation: {
      create: jest
        .fn<() => Promise<{ id: string }>>()
        .mockResolvedValue({ id: 'reservation' }),
    },
    courtBooking: {
      create: jest.fn<() => Promise<unknown>>().mockResolvedValue({}),
    },
  };
  return { tx, client: tx as unknown as Prisma.TransactionClient };
}
describe('Manual reservation lock and recheck', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(now);
  });
  afterEach(() => jest.useRealTimers());
  it('rechecks time after waiting for the court lock', async () => {
    const { tx, client } = transaction();
    tx.court.updateMany.mockImplementation(() => {
      jest.setSystemTime(new Date('2030-01-01T04:00:00Z'));
      return Promise.resolve({ count: 1 });
    });
    await expect(lockAndReserveManual(client, args)).rejects.toMatchObject({
      outcome: { kind: 'RULE_VIOLATION', code: 'START_IN_PAST' },
    });
    expect(tx.reservation.create).not.toHaveBeenCalled();
  });
  it('writes null guest identity and confirmed paid state after lock and occupancy checks', async () => {
    const { tx, client } = transaction();
    expect(await lockAndReserveManual(client, args)).toBe('reservation');
    expect(tx.court.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      tx.courtSchedule.count.mock.invocationCallOrder[0]!,
    );
    expect(tx.courtSchedule.count.mock.invocationCallOrder[0]).toBeLessThan(
      tx.reservation.create.mock.invocationCallOrder[0]!,
    );
    expect(tx.reservation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          source: 'MANUAL',
          status: 'CONFIRMED',
          resolvedById: 'manager',
          userId: null,
          total: '800.00',
        }),
      }),
    );
    expect(tx.courtSchedule.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: null,
          userEmail: null,
          isVacant: false,
        }),
      }),
    );
    expect(tx.courtBooking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: null,
          userEmail: null,
          isPaid: true,
        }),
      }),
    );
  });
  it.each(['courtSchedule', 'venueClosure'] as const)(
    'rejects occupied %s without inserting',
    async (resource) => {
      const { tx, client } = transaction();
      tx[resource].count.mockResolvedValue(1);
      await expect(lockAndReserveManual(client, args)).rejects.toMatchObject({
        outcome: { kind: 'SLOT_TAKEN' },
      });
      expect(tx.reservation.create).not.toHaveBeenCalled();
    },
  );
});
