import { Logger } from '@nestjs/common';
import { jest } from '@jest/globals';
import { VenueActivationService } from './venue-activation.service';

describe('VenueActivationService', () => {
  const updateMany = jest.fn<() => Promise<{ count: number }>>();
  let service: VenueActivationService;
  let errorLog: jest.SpiedFunction<Logger['error']>;

  beforeEach(() => {
    jest.clearAllMocks();
    updateMany.mockResolvedValue({ count: 1 });
    errorLog = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    service = new VenueActivationService({
      db: { venue: { updateMany } },
    } as never);
  });

  afterEach(() => jest.restoreAllMocks());

  it('activates only pending venues with an active tenant, rate, QR, and active court', async () => {
    await expect(service.activateIfReady('venue-1')).resolves.toBeUndefined();
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: 'venue-1',
        status: 'PENDING',
        tenant: { is: { status: 'ACTIVE' } },
        hourlyRate: { not: null },
        paymentQrKey: { not: null },
        courts: { some: { status: 'ACTIVE' } },
      },
      data: { status: 'ACTIVE' },
    });
  });

  it('does not throw when the guarded activation update fails', async () => {
    updateMany.mockRejectedValue(new Error('database unavailable'));
    await expect(service.activateIfReady('venue-1')).resolves.toBeUndefined();
    expect(errorLog).toHaveBeenCalled();
  });
});
