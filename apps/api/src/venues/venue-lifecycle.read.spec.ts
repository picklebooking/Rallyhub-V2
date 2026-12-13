import { jest } from '@jest/globals';
import { VenueLifecycleRepository } from './venue-lifecycle.repository';
it('close-check reads blockers without court/tenant writes or a locking transaction', async () => {
  const db = {
    venue: {
      findFirstOrThrow: jest.fn().mockImplementation(() =>
        Promise.resolve({
          status: 'ACTIVE',
          bookingsPausedAt: new Date(),
        }),
      ),
    },
    courtSchedule: {
      findMany: jest.fn().mockImplementation(() => Promise.resolve([])),
    },
    reservation: {
      findMany: jest.fn().mockImplementation(() => Promise.resolve([])),
    },
  };
  const repository = new VenueLifecycleRepository({ db } as never, {} as never);
  await expect(repository.check('venue', 'tenant')).resolves.toEqual({
    paused: true,
    upcoming: 0,
    holds: 0,
    awaitingReview: 0,
    canClose: true,
  });
  expect(db.venue.findFirstOrThrow).toHaveBeenCalledWith({
    where: { id: 'venue', tenantId: 'tenant' },
  });
});
