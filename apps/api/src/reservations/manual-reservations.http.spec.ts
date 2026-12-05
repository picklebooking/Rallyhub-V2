import type { ReservationResponse } from '@workspace/shared';
import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { ReservationEmailNotifications } from './reservation-email-notifications';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Manual reservations HTTP', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let manager: HttpTestSession;
  let player: HttpTestSession;
  let tenantId: string;
  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    manager = await fixtures.signUp(app);
    player = await fixtures.signUp(app);
    tenantId = (await fixtures.createTenant('ACTIVE')).id;
    await fixtures.addMember(manager.userId, tenantId, 'STAFF');
  });
  afterAll(() => teardownHttpSuite(app, fixtures));
  async function ready() {
    const venue = await fixtures.createBookingReadyVenue(tenantId, {
      timezone: 'Asia/Manila',
    });
    const court = await fixtures.createCourt(venue.id);
    return { venueId: venue.id, courtId: court.id };
  }
  const body = (courtId: string) => ({
    courtId,
    start: localSlot('Asia/Manila', 2, 600).toISOString(),
    durationHours: 1,
    guestName: 'Walk In',
    guestPhone: '12345',
    paidAtCounter: false,
  });
  const post = (
    venueId: string,
    data: ReturnType<typeof body>,
    cookie = manager.cookie,
  ) =>
    request(app.getHttpServer() as Server)
      .post(`/v1/venues/${venueId}/reservations/manual`)
      .set('Cookie', cookie)
      .send(data);
  it('manager creates a confirmed manual booking with null guest ownership and no email', async () => {
    const { venueId, courtId } = await ready();
    const email = jest.spyOn(app.get(ReservationEmailNotifications), 'created');
    const result = await post(venueId, body(courtId)).expect(201);
    expect(result.body).toMatchObject({
      status: 'CONFIRMED',
      holdExpiresAt: null,
      total: '800.00',
    });
    const row = await fixtures.db.reservation.findUniqueOrThrow({
      where: { reference: (result.body as ReservationResponse).reference },
      include: { bookings: true, schedules: true },
    });
    expect(row).toMatchObject({
      source: 'MANUAL',
      userId: null,
      guestName: 'Walk In',
      resolvedById: manager.userId,
    });
    expect(row.confirmedAt).not.toBeNull();
    expect(row.bookings[0]).toMatchObject({
      userId: null,
      userEmail: null,
      isPaid: false,
    });
    expect(row.schedules[0]).toMatchObject({
      userId: null,
      userEmail: null,
      isVacant: false,
    });
    expect(email).not.toHaveBeenCalled();
    email.mockRestore();
    const entries = await fixtures.db.activityLog.findMany({
      where: { tenantId, entityId: row.id },
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      action: 'RESERVATION_MANUAL_CREATED',
      actorId: manager.userId,
      actorRole: 'STAFF',
      actorEmail: manager.email,
      venueId,
      entityLabel: row.reference,
      after: { guestName: 'Walk In', guestPhone: '••••2345', total: '800.00' },
    });
    expect(JSON.stringify(entries[0].after)).not.toContain('12345');
  });
  it('rolls back the entire manual booking when its audit insert fails', async () => {
    const { venueId, courtId } = await ready();
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));
    try {
      await post(venueId, body(courtId)).expect(500);
      for (const count of [
        fixtures.db.reservation.count({ where: { venueId } }),
        fixtures.db.courtBooking.count({ where: { venueId } }),
        fixtures.db.courtSchedule.count({ where: { venueId } }),
        fixtures.db.activityLog.count({ where: { venueId } }),
      ])
        expect(await count).toBe(0);
    } finally {
      record.mockRestore();
    }
  });
  it('sets isPaid from paidAtCounter', async () => {
    const { venueId, courtId } = await ready();
    const result = await post(venueId, {
      ...body(courtId),
      paidAtCounter: true,
    }).expect(201);
    expect(
      await fixtures.db.courtBooking.findFirst({
        where: { reservationId: (result.body as ReservationResponse).id },
      }),
    ).toMatchObject({ isPaid: true });
  });
  it('non-manager is rejected and nothing is written', async () => {
    const { venueId, courtId } = await ready();
    expect([403, 404]).toContain(
      (await post(venueId, body(courtId), player.cookie)).status,
    );
    expect(await fixtures.db.reservation.count({ where: { venueId } })).toBe(0);
  });
  it('rejects overlap and concurrent manual/player requests leave exactly one complete booking', async () => {
    const { venueId, courtId } = await ready();
    const data = body(courtId);
    const results = await Promise.all([
      post(venueId, data),
      request(app.getHttpServer() as Server)
        .post('/v1/reservations')
        .set('Cookie', player.cookie)
        .set('X-Venue-Id', venueId)
        .send({ items: [{ courtId, start: data.start, durationHours: 1 }] }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)?.body).toMatchObject({
      code: 'SLOT_TAKEN',
    });
    expect(await fixtures.db.reservation.count({ where: { venueId } })).toBe(1);
    expect(await fixtures.db.courtSchedule.count({ where: { venueId } })).toBe(
      1,
    );
    expect(await fixtures.db.courtBooking.count({ where: { venueId } })).toBe(
      1,
    );
    expect((await post(venueId, data)).body).toMatchObject({
      code: 'SLOT_TAKEN',
    });
  });
  it('rejects a slot inside a venue closure', async () => {
    const { venueId, courtId } = await ready();
    const data = body(courtId);
    await fixtures.db.venueClosure.create({
      data: {
        venueId,
        scope: 'VENUE',
        reason: 'OTHER',
        courtIds: [],
        localDate: data.start.slice(0, 10),
        allDay: false,
        startsAt: new Date(data.start),
        endsAt: new Date(+new Date(data.start) + 3600000),
        createdById: manager.userId,
        updatedById: manager.userId,
      },
    });
    expect((await post(venueId, data).expect(409)).body).toMatchObject({
      code: 'SLOT_TAKEN',
    });
    expect(await fixtures.db.reservation.count({ where: { venueId } })).toBe(0);
  });
  it('rejects an inactive court', async () => {
    const { venueId, courtId } = await ready();
    await fixtures.db.court.update({
      where: { id: courtId },
      data: { status: 'INACTIVE' },
    });
    await post(venueId, body(courtId)).expect(409);
  });
  it.each([
    ['past', () => new Date(Date.now() - 3600000).toISOString(), 1],
    ['misaligned', () => localSlot('Asia/Manila', 2, 601).toISOString(), 1],
    [
      'over-limit duration',
      () => localSlot('Asia/Manila', 2, 600).toISOString(),
      9,
    ],
    [
      'outside opening hours',
      () => localSlot('Asia/Manila', 2, 120).toISOString(),
      1,
    ],
  ] as const)(
    'rejects %s with RULE_VIOLATION',
    async (_label, start, durationHours) => {
      const { venueId, courtId } = await ready();
      expect(
        (
          await post(venueId, {
            ...body(courtId),
            start: start(),
            durationHours,
          }).expect(400)
        ).body,
      ).toMatchObject({ code: 'RULE_VIOLATION' });
    },
  );
  it('ignores max advance and does not require QR, but requires hourly rate', async () => {
    const { venueId, courtId } = await ready();
    await fixtures.db.venue.update({
      where: { id: venueId },
      data: { paymentQrKey: null },
    });
    await post(venueId, {
      ...body(courtId),
      start: localSlot('Asia/Manila', 90, 600).toISOString(),
    }).expect(201);
    await fixtures.db.venue.update({
      where: { id: venueId },
      data: { hourlyRate: null },
    });
    expect((await post(venueId, body(courtId)).expect(409)).body).toMatchObject(
      { code: 'VENUE_NOT_READY' },
    );
  });
});
