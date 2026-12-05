import { Injectable } from '@nestjs/common';
import { ActivityLogArchiveRepository } from './activity-log-archive.repository';
import { ActivityLogService } from './activity-log.service';

/** Entries older than this many calendar months move to the archive. */
export const ARCHIVE_AFTER_MONTHS = 12;
export const ARCHIVE_BATCH_SIZE = 500;

/** `now` minus the retention window, in UTC. */
export function archiveCutoff(now: Date): Date {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - ARCHIVE_AFTER_MONTHS);
  return cutoff;
}

@Injectable()
export class ActivityLogArchiveService {
  constructor(
    private readonly repository: ActivityLogArchiveRepository,
    private readonly activity: ActivityLogService,
  ) {}

  /**
   * Moves every entry older than `cutoff` into the archive, one bounded
   * transaction per batch, then writes one platform-level run summary.
   */
  async archiveOlderThan(
    cutoff: Date,
    batchSize = ARCHIVE_BATCH_SIZE,
  ): Promise<{ moved: number; batches: number }> {
    let moved = 0;
    let batches = 0;
    for (;;) {
      const count = await this.repository.archiveBatch(cutoff, batchSize);
      if (count === 0) break;
      moved += count;
      batches += 1;
      if (count < batchSize) break;
    }
    const actor = this.activity.systemActor();
    await this.repository.transaction((tx) =>
      this.activity.record(tx, actor, {
        tenantId: null,
        action: 'ACTIVITY_LOG_ARCHIVED',
        entityType: 'ActivityLog',
        summary: `Archived ${moved} ${moved === 1 ? 'entry' : 'entries'}`,
        metadata: { moved, batches, cutoff: cutoff.toISOString() },
      }),
    );
    return { moved, batches };
  }
}
