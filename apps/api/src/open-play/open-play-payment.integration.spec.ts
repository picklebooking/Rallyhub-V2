import { ErrorConstant } from '../constants/error-code.constant';
import type { INestApplication } from '@nestjs/common';
import type {
  ListOpenPlayResponse,
  ReservationResponse,
} from '@workspace/shared';
import { randomBytes, randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { createBurstGate } from '../test-support/burst-gate';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';
import { blockingScheduleWhere } from '../court-book/court-book.repository';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb(
  'Open Play reservation payments (requires TEST_DATABASE_URL)',
  () => {
    let app: INestApplication;
    let fixtures: HttpFixtures;
    let booker: HttpTestSession;
    let staff: HttpTestSession;
    let player: HttpTestSession;
    const gate = createBurstGate();
    const start = localSlot('Asia/Manila', 2, 600);
    const agent = () => request(app.getHttpServer() as Server);
    beforeAll(async () => {
      app = await createHttpTestApp((a) =>
        a.useGlobalInterceptors(gate.interceptor),
      );
      fixtures = new HttpFixtures();
      booker = await fixtures.signUp(app);
      staff = await fixtures.signUp(app);
      player = await fixtures.signUp(app);
    });
    afterEach(() => fixtures.expireHolds());
    afterAll(() => teardownHttpSuite(app, fixtures));
    async function ready(openPlay = true) {
      const tenant = await fixtures.createTenant('ACTIVE');
      const venue = await fixtures.createBookingReadyVenue(tenant.id);
      const court = await fixtures.createCourt(venue.id);
      await fixtures.addMember(staff.userId, tenant.id, 'STAFF');
      const response = await agent()
        .post('/v1/reservations')
        .set('Cookie', booker.cookie)
        .set('X-Venue-Id', venue.id)
        .send({
          items: [
            { courtId: court.id, start: start.toISOString(), durationHours: 1 },
          ],
          ...(openPlay ? { openPlay: { isPublic: true } } : {}),
        })
        .expect(201);
      const r = response.body as ReservationResponse;
      return {
        reservation: r,
        bookingId: r.items[0].bookingId,
        venueId: venue.id,
        courtId: court.id,
      };
    }
    const list = (venueId: string) =>
      agent().get(`/v1/open-play?venueId=${venueId}`);
    it('listing and both join paths hide AWAITING_PAYMENT and PAYMENT_SUBMITTED; CONFIRMED is joinable', async () => {
      const { reservation: r, bookingId, venueId } = await ready();
      for (const status of ['AWAITING_PAYMENT', 'PAYMENT_SUBMITTED'] as const) {
        if (status === 'PAYMENT_SUBMITTED')
          await agent()
            .post(`/v1/reservations/${r.reference}/mark-paid`)
            .set('Cookie', booker.cookie)
            .expect(201);
        expect(
          ((await list(venueId)).body as ListOpenPlayResponse).items,
        ).toHaveLength(0);
        await agent()
          .get(`/v1/open-play/join/${r.openPlay!.joinToken}`)
          .expect(404);
        await agent()
          .post(`/v1/open-play/${bookingId}/join`)
          .set('Cookie', player.cookie)
          .expect(404);
      }
      await agent()
        .post(`/v1/reservations/${r.reference}/confirm`)
        .set('Cookie', staff.cookie)
        .expect(201);
      expect(
        ((await list(venueId)).body as ListOpenPlayResponse).items,
      ).toHaveLength(1);
      await agent()
        .post(`/v1/open-play/${bookingId}/join`)
        .set('Cookie', player.cookie)
        .expect(201);
    });
    it('legacy bookings with null reservation still appear', async () => {
      const { venueId, courtId } = await ready(false);
      await fixtures.db.courtBooking.create({
        data: {
          venueId,
          courtId,
          userId: booker.userId,
          userEmail: booker.email,
          bookDate: new Date(+start + 3_600_000),
          referenceId: randomUUID(),
          isActive: true,
          isOpenPlay: true,
          isOpenPlayPublic: true,
          openPlayCapacity: 4,
          openPlayJoinToken: randomBytes(24).toString('base64url'),
        },
      });
      expect(
        ((await list(venueId)).body as ListOpenPlayResponse).items,
      ).toHaveLength(1);
    });
    it('enableOpenPlay is 409 on an unconfirmed reservation, then works after confirmation', async () => {
      const { reservation: r, bookingId } = await ready(false);
      await agent()
        .patch(`/v1/open-play/${bookingId}/enable`)
        .set('Cookie', staff.cookie)
        .send({})
        .expect(409);
      await agent()
        .post(`/v1/reservations/${r.reference}/confirm`)
        .set('Cookie', staff.cookie)
        .expect(201);
      await agent()
        .patch(`/v1/open-play/${bookingId}/enable`)
        .set('Cookie', staff.cookie)
        .send({})
        .expect(200);
    });
    it('a confirmed multi-booking reservation cannot be converted to Open Play', async () => {
      const { venueId, courtId } = await ready(false);
      const second = await fixtures.createCourt(venueId);
      const time = new Date(+start + 3_600_000).toISOString();
      const response = await agent()
        .post('/v1/reservations')
        .set('Cookie', booker.cookie)
        .set('X-Venue-Id', venueId)
        .send({
          items: [courtId, second.id].map((id) => ({
            courtId: id,
            start: time,
            durationHours: 1,
          })),
        })
        .expect(201);
      const r = response.body as ReservationResponse;
      await agent()
        .post(`/v1/reservations/${r.reference}/confirm`)
        .set('Cookie', staff.cookie)
        .expect(201);
      await agent()
        .patch(`/v1/open-play/${r.items[0].bookingId}/enable`)
        .set('Cookie', staff.cookie)
        .send({})
        .expect(409);
    });
    it('booker cancel while AWAITING_PAYMENT cancels reservation and releases the slot', async () => {
      const { reservation: r, bookingId, venueId } = await ready();
      await agent()
        .post(`/v1/open-play/${bookingId}/cancel`)
        .set('Cookie', booker.cookie)
        .expect(204);
      expect(
        (
          await fixtures.db.reservation.findUniqueOrThrow({
            where: { id: r.id },
          })
        ).status,
      ).toBe('CANCELLED');
      expect(
        await fixtures.db.courtSchedule.count({
          where: { venueId, ...blockingScheduleWhere(new Date()) },
        }),
      ).toBe(0);
    });
    it.each(['PAYMENT_SUBMITTED', 'CONFIRMED'] as const)(
      'booker cancel is 409 contact venue once %s',
      async (status) => {
        const { reservation: r, bookingId } = await ready();
        await fixtures.db.reservation.update({
          where: { id: r.id },
          data: { status },
        });
        const response = await agent()
          .post(`/v1/open-play/${bookingId}/cancel`)
          .set('Cookie', booker.cookie)
          .expect(409);
        expect((response.body as { message: string }).message).toMatch(
          /contact.*venue/i,
        );
        expect(
          (
            await fixtures.db.reservation.findUniqueOrThrow({
              where: { id: r.id },
            })
          ).status,
        ).toBe(status);
        expect(
          (
            await fixtures.db.courtBooking.findUniqueOrThrow({
              where: { id: bookingId },
            })
          ).isActive,
        ).toBe(true);
      },
    );
    it('Open Play cancel and staff reject racing do not deadlock and only one succeeds', async () => {
      const { reservation: r, bookingId, venueId } = await ready();
      gate.arm(2);
      let responses: request.Response[];
      try {
        responses = await Promise.all([
          agent()
            .post(`/v1/open-play/${bookingId}/cancel`)
            .set('Cookie', booker.cookie),
          agent()
            .post(`/v1/reservations/${r.reference}/reject`)
            .set('Cookie', staff.cookie)
            .send({}),
        ]);
      } finally {
        gate.disarm();
      }
      const statuses = responses.map((r) => r.status).sort();
      expect([
        [201, 409],
        [204, 409],
      ]).toContainEqual(statuses);
      const loser = responses.find((r) => r.status === 409)!;
      expect(loser.body).not.toMatchObject({ code: 'BUSY' });
      expect((loser.body as { message: string }).message).not.toBe(
        ErrorConstant.OPEN_PLAY_MESSAGES.BUSY,
      );
      expect(
        (
          await fixtures.db.reservation.findUniqueOrThrow({
            where: { id: r.id },
          })
        ).status,
      ).toBe('CANCELLED');
      expect(
        await fixtures.db.courtSchedule.count({
          where: { venueId, ...blockingScheduleWhere(new Date()) },
        }),
      ).toBe(0);
    });
  },
);
