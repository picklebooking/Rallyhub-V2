import { jest } from '@jest/globals';
import type { PrismaService } from '../prisma/prisma.service';
import { ReservationsRepository } from './reservations.repository';

describe('Bounded reservation export reader', () => {
  it('orders earliest item starts in SQL and bounds both group and reservation reads', async () => {
    const groupBy = jest
      .fn<() => Promise<{ reservationId: string }[]>>()
      .mockResolvedValue([{ reservationId: 'b' }, { reservationId: 'a' }]);
    const findMany = jest
      .fn<() => Promise<{ id: string }[]>>()
      .mockResolvedValue([{ id: 'a' }, { id: 'b' }]);
    const repository = new ReservationsRepository({
      db: { courtBooking: { groupBy }, reservation: { findMany } },
    } as unknown as PrismaService);
    expect(
      (await repository.listExport('venue', { courtId: 'court' }, 3)).map(
        (row) => row.id,
      ),
    ).toEqual(['b', 'a']);
    expect(groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 3,
        orderBy: [{ _min: { bookDate: 'desc' } }, { reservationId: 'asc' }],
      }),
    );
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 3,
        where: { venueId: 'venue', id: { in: ['b', 'a'] } },
      }),
    );
  });
});
