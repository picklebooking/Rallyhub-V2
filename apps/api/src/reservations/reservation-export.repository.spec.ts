import type { ActivityLogService } from '../activity-log/activity-log.service';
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
    const repository = new ReservationsRepository(
      {
        db: { courtBooking: { groupBy }, reservation: { findMany } },
      } as unknown as PrismaService,
      {} as ActivityLogService,
    );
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

describe('Reservation list predicates shared with export', () => {
  const from = new Date('2030-01-07T00:00:00Z');
  const toExclusive = new Date('2030-01-08T00:00:00Z');
  it('requires court and date on the same booking', async () => {
    const findMany = jest
      .fn<(args: unknown) => Promise<never[]>>()
      .mockResolvedValue([]);
    const repository = new ReservationsRepository(
      {
        db: { reservation: { findMany } },
      } as unknown as PrismaService,
      {} as ActivityLogService,
    );
    await repository.list('venue', { courtId: 'court-b', from, toExclusive });
    const call: unknown = findMany.mock.calls[0]?.[0];
    expect(call).toMatchObject({
      where: {
        bookings: {
          some: {
            courtId: 'court-b',
            bookDate: { gte: from, lt: toExclusive },
          },
        },
      },
    });
  });
  it('requires at least one schedule alongside the completed none predicate', async () => {
    const findMany = jest
      .fn<(args: unknown) => Promise<never[]>>()
      .mockResolvedValue([]);
    const repository = new ReservationsRepository(
      {
        db: { reservation: { findMany } },
      } as unknown as PrismaService,
      {} as ActivityLogService,
    );
    await repository.list('venue', { completed: true, now: from });
    expect(findMany.mock.calls[0]?.[0]).toMatchObject({
      where: {
        status: 'CONFIRMED',
        schedules: { some: {}, none: { dateTimeVacant: { gt: from } } },
      },
    });
  });
});
