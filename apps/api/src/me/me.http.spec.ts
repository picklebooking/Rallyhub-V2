import type { INestApplication } from '@nestjs/common';
import type { ManagedVenuesResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';

type MyReservationsBody = {
  reservations: {
    reference: string;
    status: string;
    items: { start: string }[];
  }[];
};

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Managed venues HTTP (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let tenantId: string;
  let venues: string[];
  let courtId: string;
  let foreignVenue: string;
  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    tenantId = (await fixtures.createTenant('ACTIVE')).id;
    venues = [
      (await fixtures.createVenue(tenantId)).id,
      (await fixtures.createVenue(tenantId)).id,
    ];
    courtId = (await fixtures.createCourt(venues[0])).id;
    const other = await fixtures.createTenant('ACTIVE');
    foreignVenue = (await fixtures.createVenue(other.id)).id;
  });
  afterAll(() => teardownHttpSuite(app, fixtures));
  async function read(user: HttpTestSession): Promise<ManagedVenuesResponse> {
    const response = await request(app.getHttpServer() as Server)
      .get('/v1/me/managed-venues')
      .set('Cookie', user.cookie)
      .set('X-Venue-Id', foreignVenue)
      .expect(200);
    return response.body as ManagedVenuesResponse;
  }
  it.each(['OWNER', 'STAFF'] as const)(
    'returns all venues for tenant-wide %s and removes duplicate scope grants',
    async (role) => {
      const user = await fixtures.signUp(app);
      await fixtures.addMember(user.userId, tenantId, role);
      await fixtures.addMember(user.userId, tenantId, 'STAFF', venues[0]);
      const response = await read(user);
      expect(response.venues.map((v) => v.id).sort()).toEqual(
        [...venues].sort(),
      );
      for (const venue of response.venues)
        expect(venue).toMatchObject({ tenantId });
    },
  );
  it('returns only the scoped venue for a venue-scoped membership', async () => {
    const user = await fixtures.signUp(app);
    await fixtures.addMember(user.userId, tenantId, 'STAFF', venues[0]);
    expect((await read(user)).venues.map((v) => v.id)).toEqual([venues[0]]);
  });
  it('ignores inactive memberships', async () => {
    const user = await fixtures.signUp(app);
    await fixtures.addMember(user.userId, tenantId, 'STAFF', null, false);
    expect((await read(user)).venues).toEqual([]);
  });
  it('empty for a plain player', async () => {
    expect((await read(await fixtures.signUp(app))).venues).toEqual([]);
  });
  it('platform access uses the session user and works without memberships', async () => {
    const agent = () => request(app.getHttpServer() as Server);
    await agent().get('/v1/me/platform-access').expect(401);
    const user = await fixtures.signUp(app);
    const other = await fixtures.signUp(app);
    await fixtures.makePlatformAdmin(other.userId);
    const readAccess = () =>
      agent()
        .get('/v1/me/platform-access')
        .set('Cookie', user.cookie)
        .set('X-Venue-Id', foreignVenue)
        .query({ userId: other.userId })
        .expect(200);
    expect((await readAccess()).body).toEqual({ isPlatformAdmin: false });
    await fixtures.makePlatformAdmin(user.userId);
    expect((await readAccess()).body).toEqual({ isPlatformAdmin: true });
    const profile = await agent()
      .get('/users/me')
      .set('Cookie', user.cookie)
      .expect(200);
    expect(profile.body).not.toHaveProperty('isPlatformAdmin');
  });

  it('requires a session', async () => {
    await request(app.getHttpServer() as Server)
      .get('/v1/me/managed-venues')
      .expect(401);
  });

  it('returns only the signed-in user’s live reservations and a minimal summary', async () => {
    const player = await fixtures.signUp(app);
    const otherPlayer = await fixtures.signUp(app);
    const now = new Date();
    const pastStart = new Date(+now - 2 * 3_600_000);
    const pastEnd = new Date(+now - 3_600_000);
    const futureStart = new Date(+now + 3_600_000);
    const futureEnd = new Date(+now + 7_200_000);
    const liveHold = await fixtures.seedReservation({
      userId: player.userId,
      venueId: venues[0],
      courtId,
      status: 'AWAITING_PAYMENT',
      holdExpiresAt: new Date(+now + 300_000),
      start: futureStart,
      end: futureEnd,
    });
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venues[0],
      courtId,
      status: 'AWAITING_PAYMENT',
      holdExpiresAt: new Date(+now - 1_000),
      start: futureStart,
      end: futureEnd,
    });
    const submittedPastSlot = await fixtures.seedReservation({
      userId: player.userId,
      venueId: venues[0],
      courtId,
      status: 'PAYMENT_SUBMITTED',
      start: pastStart,
      end: pastEnd,
    });
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venues[0],
      courtId,
      status: 'CONFIRMED',
      start: pastStart,
      end: pastEnd,
    });
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venues[0],
      courtId,
      status: 'CANCELLED',
      rejectionReason: 'Not available',
      start: futureStart,
      end: futureEnd,
    });
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venues[0],
      courtId,
      status: 'EXPIRED',
      start: futureStart,
      end: futureEnd,
    });
    await fixtures.seedReservation({
      userId: otherPlayer.userId,
      venueId: venues[0],
      courtId,
      status: 'PAYMENT_SUBMITTED',
      start: pastStart,
      end: pastEnd,
    });

    const response = await request(app.getHttpServer() as Server)
      .get('/v1/me/reservations')
      .set('Cookie', player.cookie)
      .expect(200);
    const body = response.body as MyReservationsBody;
    expect(body.reservations.map(({ reference }) => reference)).toEqual([
      submittedPastSlot.reference,
      liveHold.reference,
    ]);
    expect(body.reservations[0].status).toBe('PAYMENT_SUBMITTED');
    const serialized = JSON.stringify(body);
    expect(serialized).not.toContain('qrUrl');
    expect(serialized).not.toContain('proof');
    expect(serialized).not.toContain('openPlay');
  });

  it('caps at the 50 most recently created live rows, then sorts by earliest item start', async () => {
    const player = await fixtures.signUp(app);
    const createdBase = new Date('2026-01-01T00:00:00.000Z');
    const slotBase = new Date('2025-01-01T00:00:00.000Z');
    const refsByIndex: string[] = [];
    for (let index = 0; index <= 50; index += 1) {
      const start = new Date(+slotBase + (50 - index) * 3_600_000);
      const end = new Date(+start + 3_600_000);
      const { reference } = await fixtures.seedReservation({
        userId: player.userId,
        venueId: venues[0],
        courtId,
        status: 'PAYMENT_SUBMITTED',
        start,
        end,
        createdAt: new Date(+createdBase + index * 60_000),
      });
      refsByIndex.push(reference);
    }

    const response = await request(app.getHttpServer() as Server)
      .get('/v1/me/reservations')
      .set('Cookie', player.cookie)
      .expect(200);
    const body = response.body as MyReservationsBody;
    expect(body.reservations).toHaveLength(50);
    expect(body.reservations.map(({ reference }) => reference)).toEqual(
      refsByIndex.slice(1).reverse(),
    );
  });

  it('requires a session to list reservations', async () => {
    await request(app.getHttpServer() as Server)
      .get('/v1/me/reservations')
      .expect(401);
  });
});
