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

describeIfDb('Open play staff activity (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let tenantId: string;
  let venueId: string;
  let courtId: string;
  let staff: HttpTestSession;
  let booker: HttpTestSession;
  const server = () => request(app.getHttpServer() as Server);
  const entries = (action: string, bookingId: string) =>
    fixtures.db.activityLog.findMany({
      where: { tenantId, action, entityId: bookingId },
      orderBy: { seq: 'asc' },
    });

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    [staff, booker] = await Promise.all([
      fixtures.signUp(app, { name: 'Open Play Staff' }),
      fixtures.signUp(app, { name: 'Open Play Booker' }),
    ]);
    tenantId = (await fixtures.createTenant('ACTIVE')).id;
    venueId = (
      await fixtures.createVenue(tenantId, { timezone: 'Asia/Manila' })
    ).id;
    courtId = (await fixtures.createCourt(venueId)).id;
    await fixtures.addMember(staff.userId, tenantId, 'STAFF');
  });
  afterAll(async () => {
    await fixtures.db.activityLog.deleteMany({ where: { tenantId } });
    await teardownHttpSuite(app, fixtures);
  });

  async function booking(daysAhead: number): Promise<string> {
    const start = localSlot('Asia/Manila', daysAhead, 600);
    const { reference } = await fixtures.seedReservation({
      userId: booker.userId,
      venueId,
      courtId,
      status: 'CONFIRMED',
      start,
      end: new Date(+start + 3_600_000),
    });
    return (
      await fixtures.db.courtBooking.findUniqueOrThrow({
        where: { referenceId: reference },
        select: { id: true },
      })
    ).id;
  }

  it('logs staff enabling open play with capacity and visibility', async () => {
    const id = await booking(3);
    await server()
      .patch(`/v1/open-play/${id}/enable`)
      .set('Cookie', staff.cookie)
      .send({ capacity: 6, isPublic: true })
      .expect(200);
    const [entry, ...rest] = await entries('OPEN_PLAY_ENABLED', id);
    expect(rest).toHaveLength(0);
    expect(entry).toMatchObject({
      actorId: staff.userId,
      actorRole: 'STAFF',
      venueId,
      entityType: 'Booking',
      before: { openPlay: false },
      after: { openPlay: true, capacity: 6, isPublic: true },
    });
    expect((entry.metadata as { venueName: string }).venueName).toContain(
      'HTTP venue',
    );
    expect(JSON.stringify([entry.before, entry.after])).not.toContain(
      'test-token',
    );
  });

  it('rolls enabling back when the audit insert fails', async () => {
    const id = await booking(4);
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));
    try {
      await server()
        .patch(`/v1/open-play/${id}/enable`)
        .set('Cookie', staff.cookie)
        .send({ capacity: 4 })
        .expect(500);
    } finally {
      record.mockRestore();
    }
    const row = await fixtures.db.courtBooking.findUniqueOrThrow({
      where: { id },
    });
    expect(row.isOpenPlay).toBe(false);
    expect(
      await fixtures.db.openPlaySeat.count({ where: { bookingId: id } }),
    ).toBe(0);
  });

  it('logs staff visibility changes only when the value changes, and never the booker', async () => {
    const id = await booking(5);
    await server()
      .patch(`/v1/open-play/${id}/enable`)
      .set('Cookie', staff.cookie)
      .send({ capacity: 4, isPublic: false })
      .expect(200);

    await server()
      .patch(`/v1/open-play/${id}/visibility`)
      .set('Cookie', staff.cookie)
      .send({ isPublic: true })
      .expect(200);
    await server()
      .patch(`/v1/open-play/${id}/visibility`)
      .set('Cookie', staff.cookie)
      .send({ isPublic: true })
      .expect(200);
    let visibility = await entries('OPEN_PLAY_VISIBILITY_CHANGED', id);
    expect(visibility).toHaveLength(1);
    expect(visibility[0]).toMatchObject({
      actorId: staff.userId,
      before: { isPublic: false },
      after: { isPublic: true },
    });

    await server()
      .patch(`/v1/open-play/${id}/visibility`)
      .set('Cookie', booker.cookie)
      .send({ isPublic: false })
      .expect(200);
    visibility = await entries('OPEN_PLAY_VISIBILITY_CHANGED', id);
    expect(visibility).toHaveLength(1);
    const row = await fixtures.db.courtBooking.findUniqueOrThrow({
      where: { id },
    });
    expect(row.isOpenPlayPublic).toBe(false);
  });

  it('rolls a staff visibility change back when the audit insert fails', async () => {
    const id = await booking(6);
    await server()
      .patch(`/v1/open-play/${id}/enable`)
      .set('Cookie', staff.cookie)
      .send({ capacity: 4, isPublic: false })
      .expect(200);
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));
    try {
      await server()
        .patch(`/v1/open-play/${id}/visibility`)
        .set('Cookie', staff.cookie)
        .send({ isPublic: true })
        .expect(500);
    } finally {
      record.mockRestore();
    }
    const row = await fixtures.db.courtBooking.findUniqueOrThrow({
      where: { id },
    });
    expect(row.isOpenPlayPublic).toBe(false);
  });
});
