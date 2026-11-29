import type { INestApplication } from '@nestjs/common';
import type { ReservationResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { createBurstGate } from '../test-support/burst-gate';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb(
  'Reservation rate limits and hold cap (requires TEST_DATABASE_URL)',
  () => {
    let app: INestApplication;
    let fixtures: HttpFixtures;
    const gate = createBurstGate();
    const start = localSlot('Asia/Manila', 2, 600).toISOString();
    beforeAll(async () => {
      app = await createHttpTestApp(
        (a) => a.useGlobalInterceptors(gate.interceptor),
        { realReservationLimits: true },
      );
      fixtures = new HttpFixtures();
    });
    afterAll(() => teardownHttpSuite(app, fixtures));
    async function ready(count = 5) {
      const a = await fixtures.signUp(app);
      const b = await fixtures.signUp(app);
      const tenant = await fixtures.createTenant('ACTIVE');
      const venue = await fixtures.createBookingReadyVenue(tenant.id);
      const courts: string[] = [];
      for (let i = 0; i < count; i++)
        courts.push((await fixtures.createCourt(venue.id)).id);
      return { a, b, venueId: venue.id, courts };
    }
    const agent = () => request(app.getHttpServer() as Server);
    const create = (user: HttpTestSession, venueId: string, courtId: string) =>
      agent()
        .post('/v1/reservations')
        .set('Cookie', user.cookie)
        .set('X-Forwarded-For', '203.0.113.12')
        .set('X-Venue-Id', venueId)
        .send({ items: [{ courtId, start, durationHours: 1 }] });
    it('create rejects the 11th request with 429 while a second user on the same IP is unaffected', async () => {
      const { a, b, venueId, courts } = await ready();
      await create(a, venueId, courts[0]).expect(201);
      for (let i = 1; i < 10; i++)
        await create(a, venueId, courts[0]).expect(409);
      await create(a, venueId, courts[0]).expect(429);
      // The legacy entry point shares the same creation budget.
      await agent()
        .post('/v1/booking/create-booking')
        .set('Cookie', a.cookie)
        .set('X-Venue-Id', venueId)
        .send({ courtId: courts[1], bookingDate: start, hours: 1 })
        .expect(429);
      await create(b, venueId, courts[1]).expect(201);
    });
    it('upload-url rejects the 11th request, per user rather than IP', async () => {
      const { a, b, venueId, courts } = await ready();
      const first = (await create(a, venueId, courts[0]).expect(201))
        .body as ReservationResponse;
      const second = (await create(b, venueId, courts[1]).expect(201))
        .body as ReservationResponse;
      const upload = (user: HttpTestSession, ref: string) =>
        agent()
          .post(`/v1/reservations/${ref}/proof/upload-url`)
          .set('Cookie', user.cookie)
          .set('X-Forwarded-For', '203.0.113.12')
          .send({ contentType: 'image/png', sizeBytes: 4 });
      for (let i = 0; i < 10; i++) await upload(a, first.reference).expect(201);
      await upload(a, first.reference).expect(429);
      await upload(b, second.reference).expect(201);
    });
    it('proofless PAYMENT_SUBMITTED reservations count toward the hold cap', async () => {
      const { a, b, venueId, courts } = await ready(6);
      const reservations: ReservationResponse[] = [];
      for (let i = 0; i < 3; i++)
        reservations.push(
          (await create(a, venueId, courts[i]).expect(201))
            .body as ReservationResponse,
        );
      const response = await create(a, venueId, courts[3]).expect(429);
      expect(response.body).toMatchObject({
        statusCode: 429,
        code: 'TOO_MANY_HOLDS',
      });
      await create(b, venueId, courts[4]).expect(201);
      await agent()
        .post(`/v1/reservations/${reservations[0].reference}/mark-paid`)
        .set('Cookie', a.cookie)
        .expect(201);
      // mark-paid clears holdExpiresAt, but without proof this remains an active
      // unpaid reservation and must still consume one place in the cap.
      await create(a, venueId, courts[3]).expect(429);
      // A submitted proof has an audit trail and no longer counts as a hold.
      await fixtures.db.reservation.update({
        where: { id: reservations[0].id },
        data: { proofReferenceNumber: 'BANK-1234' },
      });
      await create(a, venueId, courts[3]).expect(201);
      await fixtures.db.reservation.update({
        where: { id: reservations[1].id },
        data: { holdExpiresAt: new Date(Date.now() - 1) },
      });
      await create(a, venueId, courts[5]).expect(201);
    });
    it('counts holds across venues, not just the requested venue', async () => {
      const { a, venueId, courts } = await ready(3);
      for (const court of courts) await create(a, venueId, court).expect(201);
      const tenant = await fixtures.createTenant('ACTIVE');
      const otherVenue = await fixtures.createBookingReadyVenue(tenant.id);
      const otherCourt = await fixtures.createCourt(otherVenue.id);
      const response = await create(a, otherVenue.id, otherCourt.id).expect(
        429,
      );
      expect(response.body).toMatchObject({ code: 'TOO_MANY_HOLDS' });
      expect(
        await fixtures.db.reservation.count({
          where: { venueId: otherVenue.id },
        }),
      ).toBe(0);
    });
    it('concurrent requests count proofless submitted reservations under the user lock', async () => {
      const { a, venueId, courts } = await ready(8);
      const first = (await create(a, venueId, courts[0]).expect(201))
        .body as ReservationResponse;
      await create(a, venueId, courts[1]).expect(201);
      await agent()
        .post(`/v1/reservations/${first.reference}/mark-paid`)
        .set('Cookie', a.cookie)
        .expect(201);
      gate.arm(courts.length - 2);
      let responses: request.Response[];
      try {
        responses = await Promise.all(
          courts.slice(2).map((courtId) => create(a, venueId, courtId)),
        );
      } finally {
        gate.disarm();
      }
      expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
      const rejected = responses.filter((r) => r.status !== 201);
      expect(rejected).toHaveLength(5);
      for (const r of rejected) {
        expect(r.status).toBe(429);
        expect(r.body).toMatchObject({ code: 'TOO_MANY_HOLDS' });
      }
      expect(
        await fixtures.db.reservation.count({
          where: {
            userId: a.userId,
            OR: [
              {
                status: 'AWAITING_PAYMENT',
                holdExpiresAt: { gt: new Date() },
              },
              {
                status: 'PAYMENT_SUBMITTED',
                proofReceiptKey: null,
                proofReferenceNumber: null,
              },
            ],
          },
        }),
      ).toBe(3);
    });
  },
);
