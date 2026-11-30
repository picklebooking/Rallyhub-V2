import { jest } from '@jest/globals';
import { VenueActivationRepository } from './venue-activation.repository';

describe('VenueActivationRepository', () => {
  const updateMany = jest.fn<() => Promise<{ count: number }>>();
  let repository: VenueActivationRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    updateMany.mockResolvedValue({ count: 1 });
    repository = new VenueActivationRepository({
      db: { venue: { updateMany } },
    } as never);
  });

  it('only activates pending venues whose tenant, payment setup, and court are ready', async () => {
    await repository.activateIfReady('venue-1');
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
});
