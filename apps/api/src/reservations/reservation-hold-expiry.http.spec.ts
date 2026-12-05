import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb('Hold expiry sweep activity (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let tenantId: string;
  let venueId: string;
  let courtId: string;
  let player: HttpTestSession;
  const oldSecret = process.env.CRON_SECRET;
  let day = 2;
  const sweep = () =>
    request(app.getHttpServer() as Server)
      .get('/v1/internal/reservations/expire')
      .set('Authorization', 'Bearer test-cron-secret');
  const logged = (reservationId: string) =>
    fixtures.db.activityLog.findMany({
      where: {
        action: 'RESERVATION_HOLD_EXPIRED',
        entityId: reservationId,
      },
    });
  async function overdue(
    status: 'AWAITING_PAYMENT' | 'PAYMENT_SUBMITTED' = 'AWAITING_PAYMENT',
  ) {
    day += 1;
    const start = localSlot('Asia/Manila', day, 600);
    const { reference } = await fixtures.seedReservation({
      userId: player.userId,
      venueId,
      courtId,
      status,
      start,
      end: new Date(+start + 3_600_000),
      holdExpiresAt: new Date(Date.now() - 60_000),
    });
    return fixtures.db.reservation.findUniqueOrThrow({ where: { reference } });
  }

  beforeAll(async () => {
    process.env.CRON_SECRET = 'test-cron-secret';
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    player = await fixtures.signUp(app, { name: 'Hold Player' });
    const ready = await fixtures.createBookableCourt({
      timezone: 'Asia/Manila',
    });
    ({ tenantId, venueId, courtId } = ready);
  });
  afterAll(async () => {
    if (oldSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = oldSecret;
    await fixtures.db.activityLog.deleteMany({ where: { tenantId } });
    await teardownHttpSuite(app, fixtures);
  });

  it('logs one system entry per expired hold, and nothing for a paid or already-swept one', async () => {
    const holds = [await overdue(), await overdue(), await overdue()];
    const submitted = await overdue('PAYMENT_SUBMITTED');
    await sweep().expect(200);
    for (const hold of holds) {
      expect(
        (
          await fixtures.db.reservation.findUniqueOrThrow({
            where: { id: hold.id },
          })
        ).status,
      ).toBe('EXPIRED');
      const entries = await logged(hold.id);
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({
        tenantId,
        venueId,
        actorId: null,
        actorRole: 'SYSTEM',
        actorName: 'System',
        entityLabel: hold.reference,
        after: { status: 'EXPIRED' },
        before: { status: 'AWAITING_PAYMENT' },
      });
    }
    expect(
      (
        await fixtures.db.reservation.findUniqueOrThrow({
          where: { id: submitted.id },
        })
      ).status,
    ).toBe('PAYMENT_SUBMITTED');
    expect(await logged(submitted.id)).toHaveLength(0);

    await sweep().expect(200);
    for (const hold of holds) expect(await logged(hold.id)).toHaveLength(1);
  });

  it('leaves a hold that a competing transaction has locked, without logging it', async () => {
    const free = await overdue();
    const locked = await overdue();
    await fixtures.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Reservation" WHERE "id" = ${locked.id} FOR UPDATE`;
      await sweep().expect(200);
    });
    expect(
      (
        await fixtures.db.reservation.findUniqueOrThrow({
          where: { id: locked.id },
        })
      ).status,
    ).toBe('AWAITING_PAYMENT');
    expect(await logged(locked.id)).toHaveLength(0);
    expect(await logged(free.id)).toHaveLength(1);

    await sweep().expect(200);
    expect(await logged(locked.id)).toHaveLength(1);
  });

  it('expires nothing when the audit insert fails', async () => {
    const hold = await overdue();
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValue(new Error('audit unavailable'));
    try {
      await sweep().expect(500);
    } finally {
      record.mockRestore();
    }
    expect(
      (
        await fixtures.db.reservation.findUniqueOrThrow({
          where: { id: hold.id },
        })
      ).status,
    ).toBe('AWAITING_PAYMENT');
    expect(await logged(hold.id)).toHaveLength(0);
  });
});
