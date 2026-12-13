import { jest } from '@jest/globals';
import { VenueLifecycleRepository } from './venue-lifecycle.repository';
describe('Lifecycle court-set retry', () => {
  function setup(reads: { id: string }[][]) {
    const findMany = jest.fn<() => Promise<{ id: string }[]>>();
    for (const rows of reads) findMany.mockResolvedValueOnce(rows);
    const tx = {
      court: {
        findMany,
        updateMany: jest
          .fn()
          .mockImplementation(() => Promise.resolve({ count: 1 })),
      },
      tenant: {
        updateMany: jest
          .fn()
          .mockImplementation(() => Promise.resolve({ count: 1 })),
      },
    };
    const transaction = jest
      .fn<(work: (tx: unknown) => Promise<unknown>) => Promise<unknown>>()
      .mockImplementation(async (work) => work(tx));
    const repository = new VenueLifecycleRepository(
      { db: { $transaction: transaction } } as never,
      {} as never,
    );
    return { repository, transaction };
  }
  it('restarts the whole transaction when creation changed the court set', async () => {
    const { repository, transaction } = setup([
      [],
      [{ id: 'new' }],
      [{ id: 'new' }],
      [{ id: 'new' }],
    ]);
    const work = jest.fn<() => Promise<string>>().mockResolvedValue('done');
    expect(await repository.withVenueLocked('v', 't', work)).toBe('done');
    expect(transaction).toHaveBeenCalledTimes(2);
    expect(work).toHaveBeenCalledTimes(1);
  });
  it('bounds retries and does not run close with incomplete locks', async () => {
    const { repository, transaction } = setup([
      [],
      [{ id: 'a' }],
      [],
      [{ id: 'b' }],
      [],
      [{ id: 'c' }],
    ]);
    const work = jest.fn<() => Promise<void>>();
    await expect(repository.withVenueLocked('v', 't', work)).rejects.toThrow(
      'Please try again',
    );
    expect(transaction).toHaveBeenCalledTimes(3);
    expect(work).not.toHaveBeenCalled();
  });
});
