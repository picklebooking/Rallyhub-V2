import { jest } from '@jest/globals';
import { ForbiddenException } from '@nestjs/common';
import { VenueLifecycleService } from './venue-lifecycle.service';

describe('Venue lifecycle', () => {
  function setup() {
    const venue = {
      id: 'venue',
      tenantId: 'tenant',
      name: 'Club',
      status: 'ACTIVE',
      bookingsPausedAt: null,
    };
    const repository = {
      findVenue: jest.fn().mockImplementation(() => Promise.resolve(venue)),
      change: jest.fn().mockImplementation(() => Promise.resolve(undefined)),
      check: jest.fn().mockImplementation(() =>
        Promise.resolve({
          paused: false,
          upcoming: 0,
          holds: 0,
          awaitingReview: 0,
          canClose: false,
        }),
      ),
    };
    const authorization = {
      assertCanEditTenant: jest
        .fn()
        .mockImplementation(() => Promise.resolve(undefined)),
    };
    const activity = {
      resolveActor: jest
        .fn()
        .mockImplementation(() => Promise.resolve({ userId: 'owner' })),
    };
    return {
      repository,
      authorization,
      service: new VenueLifecycleService(
        repository as never,
        authorization as never,
        activity as never,
      ),
    };
  }
  it('authorizes using the stored tenant before checking or changing', async () => {
    const { service, repository, authorization } = setup();
    authorization.assertCanEditTenant.mockRejectedValue(
      new ForbiddenException() as never,
    );
    await expect(service.pause('venue', 'staff')).rejects.toThrow(
      ForbiddenException,
    );
    expect(repository.change).not.toHaveBeenCalled();
    expect(authorization.assertCanEditTenant).toHaveBeenCalledWith(
      'staff',
      'tenant',
    );
  });
  it('requires the exact venue name before close', async () => {
    const { service, repository } = setup();
    await expect(service.close('venue', 'owner', 'club')).rejects.toThrow();
    expect(repository.change).not.toHaveBeenCalled();
  });
  it('delegates a pause to the locked transaction', async () => {
    const { service, repository } = setup();
    await service.pause('venue', 'owner');
    expect(repository.change).toHaveBeenCalledWith(
      'venue',
      'tenant',
      'pause',
      expect.anything(),
      undefined,
    );
  });
});
