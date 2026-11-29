import type { INestApplication } from '@nestjs/common';
import type { ReservationResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createBurstGate } from '../test-support/burst-gate';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';
import { blockingScheduleWhere } from '../court-book/court-book.repository';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Reservation concurrency (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  const users: HttpTestSession[] = [];
  const gate = createBurstGate();
  beforeAll(async () => {
    app = await createHttpTestApp((a) =>
      a.useGlobalInterceptors(gate.interceptor),
    );
    fixtures = new HttpFixtures();
    for (let i = 0; i < 4; i++) users.push(await fixtures.signUp(app));
  });
  afterEach(() => fixtures.expireHolds());
  afterAll(() => teardownHttpSuite(app, fixtures));
  it.each([false, true])(
    'concurrent reservations, opposite court order = %s: exactly one succeeds, no partial cart or deadlock',
    async (oppositeOrder) => {
      const tenant = await fixtures.createTenant('ACTIVE');
      const venue = await fixtures.createBookingReadyVenue(tenant.id);
      const courts = [
        await fixtures.createCourt(venue.id),
        await fixtures.createCourt(venue.id),
      ];
      const start = localSlot('Asia/Manila', 2, 600).toISOString();
      const items = (oppositeOrder ? courts : [courts[0]]).map((c) => ({
        courtId: c.id,
        start,
        durationHours: 1,
      }));
      gate.arm(users.length);
      let responses: request.Response[];
      try {
        responses = await Promise.all(
          users.map((user, i) =>
            request(app.getHttpServer() as Server)
              .post('/v1/reservations')
              .set('Cookie', user.cookie)
              .set('X-Venue-Id', venue.id)
              .send({ items: i % 2 ? [...items].reverse() : items }),
          ),
        );
      } finally {
        gate.disarm();
      }
      expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
      expect(
        responses.filter((r) => r.status !== 201).map((r) => r.status),
      ).toEqual([409, 409, 409]);
      // A BUSY outcome can hide a deadlock: demand SLOT_TAKEN, not just any 409.
      for (const r of responses.filter((r) => r.status !== 201))
        expect(r.body).toMatchObject({ code: 'SLOT_TAKEN' });
      expect(
        await fixtures.db.reservation.count({ where: { venueId: venue.id } }),
      ).toBe(1);
      expect(
        await fixtures.db.courtBooking.count({ where: { venueId: venue.id } }),
      ).toBe(items.length);
      expect(
        await fixtures.db.courtSchedule.count({
          where: { venueId: venue.id, ...blockingScheduleWhere(new Date()) },
        }),
      ).toBe(items.length);
    },
  );
  async function held() {
    const tenant = await fixtures.createTenant('ACTIVE');
    const venue = await fixtures.createBookingReadyVenue(tenant.id);
    const court = await fixtures.createCourt(venue.id);
    await fixtures.addMember(users[1].userId, tenant.id, 'STAFF');
    const body = {
      items: [
        {
          courtId: court.id,
          start: localSlot('Asia/Manila', 2, 600).toISOString(),
          durationHours: 1,
        },
      ],
    };
    const response = await request(app.getHttpServer() as Server)
      .post('/v1/reservations')
      .set('Cookie', users[0].cookie)
      .set('X-Venue-Id', venue.id)
      .send(body)
      .expect(201);
    return {
      reservation: response.body as ReservationResponse,
      venueId: venue.id,
      body,
    };
  }
  it('mark-paid and concurrent new reservation at expiry never leave two blocking rows', async () => {
    const { reservation: r, venueId, body } = await held();
    await fixtures.db.reservation.update({
      where: { id: r.id },
      data: { holdExpiresAt: new Date() },
    });
    gate.arm(2);
    let responses: request.Response[];
    try {
      responses = await Promise.all([
        request(app.getHttpServer() as Server)
          .post(`/v1/reservations/${r.reference}/mark-paid`)
          .set('Cookie', users[0].cookie),
        request(app.getHttpServer() as Server)
          .post('/v1/reservations')
          .set('Cookie', users[2].cookie)
          .set('X-Venue-Id', venueId)
          .send(body),
      ]);
    } finally {
      gate.disarm();
    }
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(
      await fixtures.db.courtSchedule.count({
        where: { venueId, ...blockingScheduleWhere(new Date()) },
      }),
    ).toBe(1);
  });
  it('concurrent confirm and reject: exactly one wins via compare-and-set', async () => {
    const { reservation: r } = await held();
    gate.arm(2);
    let responses: request.Response[];
    try {
      responses = await Promise.all(
        ['confirm', 'reject'].map((action) =>
          request(app.getHttpServer() as Server)
            .post(`/v1/reservations/${r.reference}/${action}`)
            .set('Cookie', users[1].cookie)
            .send({}),
        ),
      );
    } finally {
      gate.disarm();
    }
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(responses.find((r) => r.status === 409)?.body).toMatchObject({
      code: 'INVALID_TRANSITION',
    });
    const saved = await fixtures.db.reservation.findUniqueOrThrow({
      where: { id: r.id },
    });
    expect(['CONFIRMED', 'CANCELLED']).toContain(saved.status);
  });
  it('CONFIRMED reject racing mark-paid and confirm: only staff reject wins', async () => {
    const { reservation: r } = await held();
    await request(app.getHttpServer() as Server)
      .post(`/v1/reservations/${r.reference}/confirm`)
      .set('Cookie', users[1].cookie)
      .expect(201);
    gate.arm(3);
    let responses: request.Response[];
    try {
      responses = await Promise.all(
        ['reject', 'mark-paid', 'confirm'].map((action) =>
          request(app.getHttpServer() as Server)
            .post(`/v1/reservations/${r.reference}/${action}`)
            .set(
              'Cookie',
              action === 'mark-paid' ? users[0].cookie : users[1].cookie,
            )
            .send({}),
        ),
      );
    } finally {
      gate.disarm();
    }
    expect(responses.map((r) => r.status)).toEqual([201, 409, 409]);
    for (const r of responses.filter((r) => r.status === 409))
      expect(r.body).toMatchObject({ code: 'INVALID_TRANSITION' });
    expect(
      (await fixtures.db.reservation.findUniqueOrThrow({ where: { id: r.id } }))
        .status,
    ).toBe('CANCELLED');
  });
});
