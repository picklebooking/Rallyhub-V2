import { jest } from '@jest/globals';
import { ActivityLogArchiveRepository } from './activity-log-archive.repository';
import {
  ARCHIVE_AFTER_MONTHS,
  ActivityLogArchiveService,
  archiveCutoff,
} from './activity-log-archive.service';
import type { ActivityLogService } from './activity-log.service';

describe('archiveCutoff', () => {
  it('is twelve calendar months before now, in UTC', () => {
    expect(ARCHIVE_AFTER_MONTHS).toBe(12);
    expect(
      archiveCutoff(new Date('2026-12-05T10:30:00.000Z')).toISOString(),
    ).toBe('2025-12-05T10:30:00.000Z');
  });
  it('does not mutate its input', () => {
    const now = new Date('2026-03-01T00:00:00.000Z');
    archiveCutoff(now);
    expect(now.toISOString()).toBe('2026-03-01T00:00:00.000Z');
  });
});

describe('ActivityLogArchiveService.archiveOlderThan', () => {
  const cutoff = new Date('2025-01-01T00:00:00.000Z');
  const archiveBatch = jest.fn<(c: Date, n: number) => Promise<number>>();
  const record = jest.fn<() => Promise<void>>();
  const tx = {};
  const repository = {
    archiveBatch,
    transaction: <T>(work: (client: unknown) => Promise<T>) => work(tx),
  };
  const activity = {
    systemActor: () => ({
      userId: null,
      name: 'System',
      email: null,
      role: 'SYSTEM' as const,
    }),
    record,
  };
  const service = new ActivityLogArchiveService(
    repository as never,
    activity as unknown as ActivityLogService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    record.mockResolvedValue(undefined);
  });

  it('keeps going while batches are full and stops on the first short one', async () => {
    archiveBatch
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1);
    await expect(service.archiveOlderThan(cutoff, 2)).resolves.toEqual({
      moved: 5,
      batches: 3,
    });
    expect(archiveBatch).toHaveBeenCalledTimes(3);
    expect(archiveBatch).toHaveBeenCalledWith(cutoff, 2);
  });

  it('stops when a full batch is followed by an empty one', async () => {
    archiveBatch.mockResolvedValueOnce(2).mockResolvedValueOnce(0);
    await expect(service.archiveOlderThan(cutoff, 2)).resolves.toEqual({
      moved: 2,
      batches: 1,
    });
  });

  it('writes one platform-level system summary per run, even when nothing moved', async () => {
    archiveBatch.mockResolvedValueOnce(0);
    await service.archiveOlderThan(cutoff);
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ role: 'SYSTEM', userId: null }),
      expect.objectContaining({
        tenantId: null,
        action: 'ACTIVITY_LOG_ARCHIVED',
        metadata: { moved: 0, batches: 0, cutoff: cutoff.toISOString() },
      }),
    );
  });

  it('writes no summary and rethrows when a batch fails', async () => {
    archiveBatch
      .mockResolvedValueOnce(2)
      .mockRejectedValueOnce(new Error('db'));
    await expect(service.archiveOlderThan(cutoff, 2)).rejects.toThrow('db');
    expect(record).not.toHaveBeenCalled();
  });
});

describe('ActivityLogArchiveRepository surface', () => {
  it('exposes no update or delete for archived rows', () => {
    const methods = Object.getOwnPropertyNames(
      ActivityLogArchiveRepository.prototype,
    ).filter((name) => name !== 'constructor');
    expect(methods.sort()).toEqual([
      'archiveBatch',
      'insertMany',
      'transaction',
    ]);
  });
});
