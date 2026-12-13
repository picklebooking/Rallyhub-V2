import { jest } from '@jest/globals';
import { Prisma } from '../generated/prisma/client';
import { lockAndReserveManual, lockAndReserveCourts } from './reserve-in-tx';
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
    user: {
      update: jest
        .fn<() => Promise<unknown>>()
        .mockResolvedValue({ id: 'player' }),
    },
    court: {
      findMany: jest
        .fn<() => Promise<{ id: string }[]>>()
        .mockResolvedValue([{ id: 'court' }]),
      updateMany: jest
        .fn<() => Promise<{ count: number }>>()
        .mockResolvedValue({ count: 1 }),
      findFirst: jest
        .fn<() => Promise<{ id: string }>>()
        .mockResolvedValue({ id: 'court' }),
    },
    venue: {
      findUniqueOrThrow: jest.fn<() => Promise<unknown>>().mockResolvedValue({
        id: 'venue',
        timezone: 'Asia/Manila',
        hourlyRate: new Prisma.Decimal('800'),
        bookingsPausedAt: null,
        eveningRate: null,
        eveningStartsAtMinute: 1080,
        bookingSettings: null,
      }),
    },
    courtSchedule: {
      count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
      create: jest
        .fn<(args: { data: Record<string, unknown> }) => Promise<unknown>>()
        .mockResolvedValue({}),
    },
    venueClosure: {
      count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
    },
    reservation: {
      count: jest.fn<() => Promise<number>>().mockResolvedValue(0),
      create: jest
        .fn<
          (args: { data: Record<string, unknown> }) => Promise<{ id: string }>
        >()
        .mockResolvedValue({ id: 'reservation' }),
    },
    courtBooking: {
      create: jest
        .fn<(args: { data: Record<string, unknown> }) => Promise<unknown>>()
        .mockResolvedValue({}),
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
      tx.courtSchedule.count.mock.invocationCallOrder[0],
    );
    expect(tx.courtSchedule.count.mock.invocationCallOrder[0]).toBeLessThan(
      tx.reservation.create.mock.invocationCallOrder[0],
    );
    expect(tx.reservation.create.mock.calls[0]?.[0].data).toMatchObject({
      source: 'MANUAL',
      status: 'CONFIRMED',
      resolvedById: 'manager',
      userId: null,
      total: '800.00',
    });
    expect(tx.courtSchedule.create.mock.calls[0]?.[0].data).toMatchObject({
      userId: null,
      userEmail: null,
      isVacant: false,
    });
    expect(tx.courtBooking.create.mock.calls[0]?.[0].data).toMatchObject({
      userId: null,
      userEmail: null,
      isPaid: true,
    });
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

function venueWithGrid(startAlignment: 'HOUR' | 'HALF_HOUR') {
  return {
    id: 'venue',
    timezone: 'Asia/Manila',
    hourlyRate: new Prisma.Decimal('800'),
    bookingsPausedAt: null,
    eveningRate: null,
    eveningStartsAtMinute: 1080,
    paymentQrKey: 'qr',
    equipmentRentalEnabled: false,
    bookingSettings: {
      minDurationHours: 1,
      maxDurationHours: 3,
      horizonDays: 60,
      startAlignment,
      openingHours: [
        { weekday: 'TUESDAY', opensAtMinute: 450, closesAtMinute: 1200 },
      ],
    },
  };
}
describe('online/Open Play versus staff alignment at transaction boundary', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(now));
  afterEach(() => jest.useRealTimers());
  it.each([false, true])(
    'tenant A cannot book a court in tenant B venue (manual=%s)',
    async (manual) => {
      const { tx, client } = transaction();
      tx.court.updateMany.mockResolvedValue({ count: 0 });
      const foreignCourt = 'tenant-b-court';
      const request = manual
        ? lockAndReserveManual(client, {
            ...args,
            venueId: 'tenant-a-venue',
            courtId: foreignCourt,
          })
        : lockAndReserveCourts(client, {
            venueId: 'tenant-a-venue',
            owner: { id: 'player', email: 'player@example.test' },
            reference: 'REF',
            now,
            joinToken: null,
            items: [
              { courtId: foreignCourt, start: args.start, durationHours: 1 },
            ],
          });
      await expect(request).rejects.toMatchObject({
        outcome: { kind: 'COURT_NOT_BOOKABLE', courtId: foreignCourt },
      });
      expect(tx.court.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: foreignCourt, venueId: 'tenant-a-venue' },
        }),
      );
      expect(tx.reservation.create).not.toHaveBeenCalled();
      expect(tx.courtBooking.create).not.toHaveBeenCalled();
    },
  );
  it.each([false, true])(
    'online booking (openPlay=%s) accepts :30 opening even under HOUR',
    async (openPlay) => {
      const { tx, client } = transaction();
      tx.venue.findUniqueOrThrow.mockResolvedValue(venueWithGrid('HOUR'));
      await expect(
        lockAndReserveCourts(client, {
          venueId: 'venue',
          owner: { id: 'player', email: 'player@example.test' },
          reference: 'REF',
          now,
          joinToken: null,
          items: [
            {
              courtId: 'court',
              start: '2030-01-01T03:30:00Z',
              durationHours: 1,
            },
          ],
          ...(openPlay ? { openPlay: { isPublic: true } } : {}),
        }),
      ).resolves.toBe('reservation');
      expect(tx.court.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'court', venueId: 'venue' } }),
      );
      expect(tx.courtBooking.create.mock.calls[0]?.[0].data.isOpenPlay).toBe(
        openPlay,
      );
    },
  );
  it.each([false, true])(
    'online booking (openPlay=%s) rejects off-grid starts even under HALF_HOUR',
    async (openPlay) => {
      const { tx, client } = transaction();
      tx.venue.findUniqueOrThrow.mockResolvedValue(venueWithGrid('HALF_HOUR'));
      await expect(
        lockAndReserveCourts(client, {
          venueId: 'venue',
          owner: { id: 'player', email: 'player@example.test' },
          reference: 'REF',
          now,
          joinToken: null,
          items: [
            {
              courtId: 'court',
              start: '2030-01-01T03:00:00Z',
              durationHours: 1,
            },
          ],
          ...(openPlay ? { openPlay: { isPublic: true } } : {}),
        }),
      ).rejects.toMatchObject({ outcome: { code: 'NOT_SLOT_ALIGNED' } });
      expect(tx.reservation.create).not.toHaveBeenCalled();
    },
  );
  it.each(['HOUR', 'HALF_HOUR'] as const)(
    'manual bookings always accept the opening grid under %s',
    async (alignment) => {
      const { tx, client } = transaction();
      tx.venue.findUniqueOrThrow.mockResolvedValue(venueWithGrid(alignment));
      await expect(
        lockAndReserveManual(client, {
          ...args,
          start: '2030-01-01T03:30:00Z',
        }),
      ).resolves.toBe('reservation');
    },
  );
  it('manual HALF_HOUR allows an additional whole-hour start', async () => {
    const { tx, client } = transaction();
    tx.venue.findUniqueOrThrow.mockResolvedValue(venueWithGrid('HALF_HOUR'));
    await expect(lockAndReserveManual(client, args)).resolves.toBe(
      'reservation',
    );
  });
});
