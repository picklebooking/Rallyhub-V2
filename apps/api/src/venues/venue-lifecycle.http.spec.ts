import type { Server } from 'node:http';
import type { ReservationResponse, VenueCloseCheck } from '@workspace/shared';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { localSlot } from '../test-support/booking-times';
import { randomUUID } from 'node:crypto';
import type { HttpTestSession } from '../test-support/auth-session';
const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Venue lifecycle HTTP', () => {
  let app: INestApplication;
  let f: HttpFixtures;
  let owner: HttpTestSession;
  let staff: HttpTestSession;
  let foreign: HttpTestSession;
  let tenantId: string;
  let venueId: string;
  let courtId: string;
  beforeAll(async () => {
    app = await createHttpTestApp();
    f = new HttpFixtures();
    owner = await f.signUp(app);
    staff = await f.signUp(app);
    foreign = await f.signUp(app);
    tenantId = (await f.createTenant('ACTIVE')).id;
    await f.addMember(owner.userId, tenantId, 'OWNER');
    await f.addMember(
      foreign.userId,
      (await f.createTenant('ACTIVE')).id,
      'OWNER',
    );
  });
  beforeEach(async () => {
    venueId = (await f.createBookingReadyVenue(tenantId)).id;
    courtId = (await f.createCourt(venueId)).id;
    await f.addMember(staff.userId, tenantId, 'STAFF', venueId);
  });
  afterAll(() => teardownHttpSuite(app, f));
  const post = (action: string, user = owner) =>
    request(app.getHttpServer() as Server)
      .post(`/v1/venues/${venueId}/${action}`)
      .set('Cookie', user.cookie);
  it('pause stops new online bookings but not manual ones', async () => {
    await post('pause').expect(204);
    const start = localSlot('Asia/Manila', 2, 960).toISOString();
    await request(app.getHttpServer() as Server)
      .post('/v1/reservations')
      .set('Cookie', owner.cookie)
      .set('X-Venue-Id', venueId)
      .send({ items: [{ courtId, start, durationHours: 1 }] })
      .expect(409);
    await request(app.getHttpServer() as Server)
      .post(`/v1/venues/${venueId}/reservations/manual`)
      .set('Cookie', owner.cookie)
      .send({
        courtId,
        start,
        durationHours: 1,
        guestName: 'Walk in',
        paidAtCounter: false,
      })
      .expect(201);
  });
  it('a hold made before pause can still submit payment', async () => {
    const start = localSlot('Asia/Manila', 2, 960).toISOString();
    const r = await request(app.getHttpServer() as Server)
      .post('/v1/reservations')
      .set('Cookie', owner.cookie)
      .set('X-Venue-Id', venueId)
      .send({ items: [{ courtId, start, durationHours: 1 }] })
      .expect(201);
    await post('pause').expect(204);
    await request(app.getHttpServer() as Server)
      .post(
        `/v1/reservations/${(r.body as ReservationResponse).reference}/mark-paid`,
      )
      .set('Cookie', owner.cookie)
      .expect(201);
  });
  it('close revokes invites and removes public detail', async () => {
    const invite = await f.db.teamInvite.create({
      data: {
        tenantId,
        venueId,
        email: 'staff@example.test',
        role: 'STAFF',
        tokenHash: randomUUID(),
        invitedById: owner.userId,
        expiresAt: new Date(Date.now() + 86400000),
      },
    });
    await post('pause').expect(204);
    const v = await f.db.venue.findUniqueOrThrow({ where: { id: venueId } });
    await post('close').send({ confirmName: v.name }).expect(204);
    expect(
      (await f.db.teamInvite.findUniqueOrThrow({ where: { id: invite.id } }))
        .revokedAt,
    ).not.toBeNull();
    await request(app.getHttpServer() as Server)
      .get(`/v1/public/venues/${v.slug}`)
      .expect(404);
  });
  it('pause racing with an online booking either precedes it or retains the earlier hold', async () => {
    const start = localSlot('Asia/Manila', 2, 960).toISOString();
    const [pause, booking] = await Promise.all([
      post('pause'),
      request(app.getHttpServer() as Server)
        .post('/v1/reservations')
        .set('Cookie', owner.cookie)
        .set('X-Venue-Id', venueId)
        .send({ items: [{ courtId, start, durationHours: 1 }] }),
    ]);
    expect(pause.status).toBe(204);
    expect([201, 409]).toContain(booking.status);
    expect(await f.db.reservation.count({ where: { venueId } })).toBe(
      booking.status === 201 ? 1 : 0,
    );
  });
  it.each(['pause', 'resume', 'close'])(
    'staff and other tenant cannot %s',
    async (action) => {
      await post(action, staff).send({ confirmName: 'x' }).expect(403);
      await post(action, foreign).send({ confirmName: 'x' }).expect(403);
    },
  );
  it('close is refused while not paused', async () => {
    const v = await f.db.venue.findUniqueOrThrow({ where: { id: venueId } });
    await post('close').send({ confirmName: v.name }).expect(409);
  });
  it('close requires exact venue name', async () => {
    await post('pause').expect(204);
    await post('close').send({ confirmName: 'wrong' }).expect(400);
  });
  it.each(['CONFIRMED', 'AWAITING_PAYMENT', 'PAYMENT_SUBMITTED'] as const)(
    'blocks close for %s',
    async (status) => {
      await f.seedReservation({
        userId: owner.userId,
        venueId,
        courtId,
        status,
        start: new Date(Date.now() + 86400000),
        end: new Date(Date.now() + 90000000),
        holdExpiresAt: new Date(Date.now() + 600000),
      });
      await post('pause').expect(204);
      const check = await request(app.getHttpServer() as Server)
        .get(`/v1/venues/${venueId}/close-check`)
        .set('Cookie', owner.cookie)
        .expect(200);
      expect((check.body as VenueCloseCheck).canClose).toBe(false);
      const v = await f.db.venue.findUniqueOrThrow({ where: { id: venueId } });
      await post('close').send({ confirmName: v.name }).expect(409);
    },
  );
  it('a booking still running blocks close', async () => {
    await f.seedReservation({
      userId: owner.userId,
      venueId,
      courtId,
      status: 'CONFIRMED',
      start: new Date(Date.now() - 3600000),
      end: new Date(Date.now() + 3600000),
    });
    await post('pause').expect(204);
    const c = await request(app.getHttpServer() as Server)
      .get(`/v1/venues/${venueId}/close-check`)
      .set('Cookie', owner.cookie)
      .expect(200);
    expect((c.body as VenueCloseCheck).upcoming).toBe(1);
  });
  it('expired hold does not block close; closed venue refuses court creation', async () => {
    await f.seedReservation({
      userId: owner.userId,
      venueId,
      courtId,
      status: 'AWAITING_PAYMENT',
      start: new Date(Date.now() + 86400000),
      end: new Date(Date.now() + 90000000),
      holdExpiresAt: new Date(Date.now() - 1000),
    });
    await post('pause').expect(204);
    const v = await f.db.venue.findUniqueOrThrow({ where: { id: venueId } });
    await post('close').send({ confirmName: v.name }).expect(204);
    expect(
      (await f.db.venue.findUniqueOrThrow({ where: { id: venueId } })).status,
    ).toBe('INACTIVE');
    await request(app.getHttpServer() as Server)
      .post('/courts')
      .set('Cookie', owner.cookie)
      .set('X-Venue-Id', venueId)
      .send({ venueId, name: 'New court' })
      .expect(409);
  });
});
