import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { INTERACTIVE_TX_OPTIONS } from '../prisma/interactive-transaction';
import { PrismaService } from '../prisma/prisma.service';

type ArchiveRow = Prisma.ActivityLogArchiveCreateManyInput;

const json = (value: Prisma.JsonValue | null) =>
  value === null ? Prisma.DbNull : (value as Prisma.InputJsonValue);

/**
 * Cold storage for old log rows. Append-only like the hot table: the only
 * writes are `insertMany` (copy in) and `archiveBatch`, the single path that
 * removes anything from the hot table, and only rows it just copied. There is
 * no update or delete for archived rows.
 */
@Injectable()
export class ActivityLogArchiveRepository {
  constructor(private readonly prisma: PrismaService) {}

  async insertMany(
    tx: Prisma.TransactionClient,
    rows: ArchiveRow[],
  ): Promise<number> {
    const result = await tx.activityLogArchive.createMany({ data: rows });
    return result.count;
  }

  /**
   * Moves up to `batchSize` rows older than `cutoff`, oldest first, in one
   * transaction: lock (SKIP LOCKED), copy with id, seq and createdAt intact,
   * delete the same ids from the hot table, and roll back if the copied and
   * deleted counts do not match. Returns how many rows moved.
   */
  archiveBatch(cutoff: Date, batchSize: number): Promise<number> {
    return this.prisma.db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT "id" FROM "ActivityLog"
        WHERE "createdAt" < ${cutoff}
        ORDER BY "seq" ASC
        LIMIT ${batchSize}
        FOR UPDATE SKIP LOCKED
      `);
      if (locked.length === 0) return 0;
      const ids = locked.map((row) => row.id);
      const rows = await tx.activityLog.findMany({
        where: { id: { in: ids } },
        orderBy: { seq: 'asc' },
      });
      const copied = await this.insertMany(
        tx,
        rows.map((row) => ({
          ...row,
          before: json(row.before),
          after: json(row.after),
          metadata: json(row.metadata),
        })),
      );
      const removed = await tx.activityLog.deleteMany({
        where: { id: { in: ids } },
      });
      if (copied !== rows.length || removed.count !== rows.length)
        throw new Error(
          `Activity log archive mismatch: selected ${rows.length}, copied ${copied}, removed ${removed.count}`,
        );
      return rows.length;
    }, INTERACTIVE_TX_OPTIONS);
  }

  /** Runs work in one transaction, so the run summary entry commits atomically. */
  transaction<T>(
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.db.$transaction(work, INTERACTIVE_TX_OPTIONS);
  }
}
