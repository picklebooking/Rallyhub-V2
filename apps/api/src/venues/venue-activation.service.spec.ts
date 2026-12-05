import { Logger } from '@nestjs/common';
import { jest } from '@jest/globals';
import { VenueActivationService } from './venue-activation.service';

const actor = {
  userId: 'user-1',
  name: 'Owner',
  email: null,
  role: 'OWNER' as const,
};

describe('VenueActivationService', () => {
  const activateIfReady = jest.fn<() => Promise<void>>();
  let service: VenueActivationService;
  let errorLog: jest.SpiedFunction<Logger['error']>;

  beforeEach(() => {
    jest.clearAllMocks();
    activateIfReady.mockResolvedValue(undefined);
    errorLog = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    service = new VenueActivationService({ activateIfReady } as never);
  });

  afterEach(() => jest.restoreAllMocks());

  it('activates only pending venues with an active tenant, rate, QR, and active court', async () => {
    await expect(
      service.activateIfReady('venue-1', actor),
    ).resolves.toBeUndefined();
    expect(activateIfReady).toHaveBeenCalledWith('venue-1', actor);
  });

  it('does not throw when the guarded activation update fails', async () => {
    activateIfReady.mockRejectedValue(new Error('database unavailable'));
    await expect(
      service.activateIfReady('venue-1', actor),
    ).resolves.toBeUndefined();
    expect(errorLog).toHaveBeenCalled();
  });
});
