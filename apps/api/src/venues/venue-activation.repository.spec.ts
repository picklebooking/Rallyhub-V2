import { jest } from '@jest/globals';
import { VenueActivationRepository } from './venue-activation.repository';

describe('VenueActivationRepository', () => {
  const updateMany = jest.fn<() => Promise<{ count: number }>>();
  const findUniqueOrThrow = jest.fn<() => Promise<unknown>>();
  const record = jest.fn<() => Promise<void>>();
  const actor = {
    userId: 'user-1',
    name: 'Owner',
    email: 'owner@example.com',
    role: 'OWNER' as const,
  };
  let repository: VenueActivationRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    updateMany.mockResolvedValue({ count: 1 });
    findUniqueOrThrow.mockResolvedValue({
      id: 'venue-1',
      tenantId: 'tenant-1',
      name: 'Court House',
      timezone: 'Asia/Manila',
    });
    record.mockResolvedValue(undefined);
    const db = {
      venue: { updateMany, findUniqueOrThrow },
    };
    repository = new VenueActivationRepository(
      {
        db: {
          ...db,
          $transaction: (callback: (tx: typeof db) => unknown) => callback(db),
        },
      } as never,
      { record } as never,
    );
  });

  it('only activates pending venues whose tenant, payment setup, and court are ready', async () => {
    await repository.activateIfReady('venue-1', actor);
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

  it('records VENUE_ACTIVATED once, in the same transaction, when the status changed', async () => {
    await repository.activateIfReady('venue-1', actor);
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(
      expect.anything(),
      actor,
      expect.objectContaining({
        action: 'VENUE_ACTIVATED',
        venueId: 'venue-1',
        before: { status: 'PENDING' },
        after: { status: 'ACTIVE' },
        metadata: { venueName: 'Court House', venueTimezone: 'Asia/Manila' },
      }),
    );
  });

  it('records nothing when the venue was not activated by this call', async () => {
    updateMany.mockResolvedValue({ count: 0 });
    await repository.activateIfReady('venue-1', actor);
    expect(record).not.toHaveBeenCalled();
  });
});
