import { jest } from '@jest/globals';
import { OpenPlayRepository } from './open-play.repository';
it('loads schedules only for the cancelled games returned in this venue/date window', async () => {
  const date = new Date('2026-12-15T00:00:00Z');
  const findMany = jest
    .fn<(...args: unknown[]) => Promise<unknown[]>>()
    .mockResolvedValue([
      {
        id: 'game',
        courtId: 'court',
        referenceId: 'ref',
        bookDate: date,
        isVenueHosted: true,
        openPlayCancelledAt: date,
        user: null,
        court: { id: 'court', name: 'Court', venue: { name: 'Club' } },
      },
    ]);
  const schedules = jest
    .fn<(...args: unknown[]) => Promise<unknown[]>>()
    .mockResolvedValue([
      {
        courtId: 'court',
        referenceId: 'ref',
        bookedDate: date,
        dateTimeVacant: new Date(+date + 3600000),
      },
    ]);
  const repo = new OpenPlayRepository(
    {
      db: {
        courtBooking: { findMany },
        courtSchedule: { findMany: schedules },
      },
    } as never,
    {} as never,
  );
  const games = await repo.listVenueCancelled({
    venueId: 'venue',
    start: date,
    end: new Date(+date + 86400000),
  });
  expect(games).toHaveLength(1);
  expect(schedules).toHaveBeenCalledWith(
    expect.objectContaining({
      where: {
        venueId: 'venue',
        OR: [{ courtId: 'court', referenceId: 'ref', bookedDate: date }],
      },
    }),
  );
  const query = findMany.mock.calls[0]?.[0] as {
    select: { court: { select: Record<string, unknown> } };
  };
  expect(query.select.court.select).not.toHaveProperty('schedules');
});
