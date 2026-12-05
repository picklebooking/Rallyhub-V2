import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { ACTIVITY_ACTIONS } from './activity-log.actions';
import { ActivityLogService } from './activity-log.service';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('ActivityLog (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let prisma: PrismaService;
  let service: ActivityLogService;
  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    prisma = app.get(PrismaService);
    service = app.get(ActivityLogService);
  });
  afterAll(() => teardownHttpSuite(app, fixtures));

  it('a transaction that records then throws leaves no row', async () => {
    const tenantId = randomUUID();
    await expect(
      prisma.db.$transaction(async (tx) => {
        await service.record(tx, service.systemActor(), {
          tenantId,
          action: ACTIVITY_ACTIONS.PAYMENT_CONFIRMED,
          entityType: 'Reservation',
          summary: 'rolled back',
        });
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    expect(await prisma.db.activityLog.count({ where: { tenantId } })).toBe(0);
  });

  it('keeps the actor snapshot and increasing seq without any user row', async () => {
    const tenantId = randomUUID();
    const actor = {
      userId: randomUUID(),
      name: 'Removed Person',
      email: 'gone@example.com',
      role: 'STAFF' as const,
    };
    await prisma.db.$transaction(async (tx) => {
      for (const summary of ['one', 'two'])
        await service.record(tx, actor, {
          tenantId,
          action: ACTIVITY_ACTIONS.TEAM_MEMBER_REMOVED,
          entityType: 'TenantMember',
          summary,
        });
    });
    const rows = await prisma.db.activityLog.findMany({
      where: { tenantId },
      orderBy: { seq: 'asc' },
    });
    expect(rows.map((r) => r.summary)).toEqual(['one', 'two']);
    expect(rows[0].actorName).toBe('Removed Person');
    expect(rows[0].actorRole).toBe('STAFF');
    expect(rows[1].seq > rows[0].seq).toBe(true);
  });
});
