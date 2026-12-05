import { jest } from '@jest/globals';
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { ActivityLogArchiveRepository } from './activity-log-archive.repository';
import { ActivityLogArchiveService } from './activity-log-archive.service';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

// Rows from the 1990s so the cutoff below can never touch another suite's data.
const OLD = new Date('1995-06-15T08:00:00.000Z');
const CUTOFF = new Date('1996-01-01T00:00:00.000Z');
const NEWER = new Date('1997-01-01T00:00:00.000Z');

describeIfDb('ActivityLog archive mover (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let prisma: PrismaService;
  let service: ActivityLogArchiveService;
  let repository: ActivityLogArchiveRepository;
  const tenants: string[] = [];

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    prisma = app.get(PrismaService);
    service = app.get(ActivityLogArchiveService);
    repository = app.get(ActivityLogArchiveRepository);
  });
  afterAll(async () => {
    await prisma.db.activityLog.deleteMany({
      where: { tenantId: { in: tenants } },
    });
    await prisma.db.activityLogArchive.deleteMany({
      where: { tenantId: { in: tenants } },
    });
    await teardownHttpSuite(app, fixtures);
  });

  async function seed(createdAt: Date, count: number): Promise<string> {
    const tenantId = randomUUID();
    tenants.push(tenantId);
    for (let index = 0; index < count; index += 1)
      await prisma.db.activityLog.create({
        data: {
          tenantId,
          venueId: randomUUID(),
          actorId: randomUUID(),
          actorName: 'Archived Person',
          actorEmail: 'archived@example.com',
          actorRole: 'STAFF',
          action: 'PAYMENT_CONFIRMED',
          entityType: 'Reservation',
          entityId: randomUUID(),
          entityLabel: `RH-${index}`,
          summary: `entry ${index}`,
          before: { status: 'PAYMENT_SUBMITTED' },
          after: { status: 'CONFIRMED' },
          createdAt,
        },
      });
    return tenantId;
  }
  const hot = (tenantId: string) =>
    prisma.db.activityLog.findMany({
      where: { tenantId },
      orderBy: { seq: 'asc' },
    });
  const cold = (tenantId: string) =>
    prisma.db.activityLogArchive.findMany({
      where: { tenantId },
      orderBy: { seq: 'asc' },
    });

  it('moves old rows with identical values, id, seq and createdAt, and leaves newer rows', async () => {
    const oldTenant = await seed(OLD, 3);
    const newTenant = await seed(NEWER, 2);
    const before = await hot(oldTenant);

    const result = await service.archiveOlderThan(CUTOFF, 2);

    expect(result.moved).toBeGreaterThanOrEqual(3);
    expect(result.batches).toBeGreaterThanOrEqual(2);
    expect(await hot(oldTenant)).toHaveLength(0);
    expect(await cold(oldTenant)).toEqual(before);
    expect(await hot(newTenant)).toHaveLength(2);
    expect(await cold(newTenant)).toHaveLength(0);
  });

  it('a second run moves nothing', async () => {
    await seed(OLD, 1);
    await service.archiveOlderThan(CUTOFF);
    const again = await service.archiveOlderThan(CUTOFF);
    expect(again).toEqual({ moved: 0, batches: 0 });
  });

  it('records a platform-level system summary for the run', async () => {
    await seed(OLD, 2);
    const { moved, batches } = await service.archiveOlderThan(CUTOFF);
    const [latest] = await prisma.db.activityLog.findMany({
      where: { tenantId: null, action: 'ACTIVITY_LOG_ARCHIVED' },
      orderBy: { seq: 'desc' },
      take: 1,
    });
    expect(latest).toMatchObject({
      actorId: null,
      actorRole: 'SYSTEM',
      metadata: { moved, batches, cutoff: CUTOFF.toISOString() },
    });
    await prisma.db.activityLog.deleteMany({
      where: { tenantId: null, action: 'ACTIVITY_LOG_ARCHIVED' },
    });
  });

  it('rolls both tables back when the copy count does not match', async () => {
    const tenantId = await seed(OLD, 2);
    const before = await hot(tenantId);
    const insertMany = repository.insertMany.bind(
      repository,
    ) as ActivityLogArchiveRepository['insertMany'];
    const spy = jest
      .spyOn(repository, 'insertMany')
      .mockImplementation(async (tx, rows) => (await insertMany(tx, rows)) + 1);
    try {
      await expect(service.archiveOlderThan(CUTOFF)).rejects.toThrow(
        /archive mismatch/,
      );
    } finally {
      spy.mockRestore();
    }
    expect(await hot(tenantId)).toEqual(before);
    expect(await cold(tenantId)).toHaveLength(0);
  });

  it('rolls both tables back when a failure lands after the copy', async () => {
    const tenantId = await seed(OLD, 2);
    const before = await hot(tenantId);
    const insertMany = repository.insertMany.bind(
      repository,
    ) as ActivityLogArchiveRepository['insertMany'];
    const spy = jest
      .spyOn(repository, 'insertMany')
      .mockImplementation(async (tx, rows) => {
        await insertMany(tx, rows);
        throw new Error('crash after insert');
      });
    try {
      await expect(service.archiveOlderThan(CUTOFF)).rejects.toThrow(
        'crash after insert',
      );
    } finally {
      spy.mockRestore();
    }
    expect(await hot(tenantId)).toEqual(before);
    expect(await cold(tenantId)).toHaveLength(0);
  });

  it('skips a row another transaction has locked and picks it up next run', async () => {
    const tenantId = await seed(OLD, 2);
    const [first] = await hot(tenantId);
    await prisma.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "ActivityLog" WHERE "id" = ${first.id} FOR UPDATE`;
      await service.archiveOlderThan(CUTOFF);
    });
    expect((await hot(tenantId)).map((row) => row.id)).toEqual([first.id]);
    await service.archiveOlderThan(CUTOFF);
    expect(await hot(tenantId)).toHaveLength(0);
    expect(await cold(tenantId)).toHaveLength(2);
  });
});
