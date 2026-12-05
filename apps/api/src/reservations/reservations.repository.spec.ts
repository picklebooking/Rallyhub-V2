import type { ActivityLogService } from '../activity-log/activity-log.service';
import { jest } from '@jest/globals';
import { Prisma } from '../generated/prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import { ReservationsRepository } from './reservations.repository';
import type { CreateReservationArgs } from './reservation-types';

const args: CreateReservationArgs = {
  venueId: 'venue',
  owner: { id: 'user', email: 'p@example.com' },
  items: [
    { courtId: 'court', start: '2026-12-01T02:00:00Z', durationHours: 1 },
  ],
  reference: 'REF',
  now: new Date(),
  joinToken: null,
};
describe('ReservationsRepository transaction failures', () => {
  const transaction = jest.fn<() => Promise<never>>();
  const repository = new ReservationsRepository(
    {
      db: { $transaction: transaction },
    } as unknown as PrismaService,
    {} as ActivityLogService,
  );
  it.each(['P2002', 'P2028', 'P2034'])(
    'maps %s to BUSY after transaction rollback',
    async (code) => {
      transaction.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('conflict', {
          code,
          clientVersion: '7',
        }),
      );
      expect(await repository.createWithBookings(args)).toEqual({
        kind: 'BUSY',
      });
    },
  );
  it('does not hide unexpected database errors', async () => {
    const error = new Error('database unavailable');
    transaction.mockRejectedValue(error);
    await expect(repository.createWithBookings(args)).rejects.toBe(error);
  });
});
