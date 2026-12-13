import type { Server } from 'node:http';
import type { VenuePlayersResponse } from '@workspace/shared';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
const body = (r: request.Response): VenuePlayersResponse =>
  r.body as VenuePlayersResponse;
const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Venue players HTTP', () => {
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
    [owner, staff, foreign] = await Promise.all([
      f.signUp(app),
      f.signUp(app),
      f.signUp(app),
    ]);
    tenantId = (await f.createTenant('ACTIVE')).id;
    await f.addMember(owner.userId, tenantId, 'OWNER');
    await f.addMember(
      foreign.userId,
      (await f.createTenant('ACTIVE')).id,
      'OWNER',
    );
  });
  beforeEach(async () => {
    venueId = (await f.createVenue(tenantId, { status: 'ACTIVE' })).id;
    courtId = (await f.createCourt(venueId)).id;
    await f.addMember(staff.userId, tenantId, 'STAFF', venueId);
  });
  afterAll(() => teardownHttpSuite(app, f));
  const get = (query = '', actor = owner) =>
    request(app.getHttpServer() as Server)
      .get(`/v1/venues/${venueId}/players${query}`)
      .set('Cookie', actor.cookie);
  async function seed(
    status: 'CONFIRMED' | 'CANCELLED' | 'AWAITING_PAYMENT' = 'CONFIRMED',
    guestName?: string,
    hosted = false,
  ) {
    const r = await f.seedReservation({
      userId: owner.userId,
      venueId,
      courtId,
      status,
      start: new Date(Date.now() - 7200000),
      end: new Date(Date.now() - 3600000),
    });
    if (guestName)
      await f.db.reservation.update({
        where: { reference: r.reference },
        data: { userId: null, guestName },
      });
    if (hosted)
      await f.db.courtBooking.updateMany({
        where: { reservation: { reference: r.reference }, venueId },
        data: { isVenueHosted: true },
      });
  }
  it('confirmed only, hosted excluded, and no internal aggregate fields returned', async () => {
    await seed();
    await seed('CANCELLED');
    await seed('AWAITING_PAYMENT');
    await seed('CONFIRMED', undefined, true);
    const r = await get().expect(200);
    expect(body(r).total).toBe(1);
    expect(body(r).players[0].bookings).toBe(1);
    expect(body(r).players[0]).not.toHaveProperty('recentVisits');
    expect(body(r).players[0]).not.toHaveProperty('searchText');
  });
  it('stats ignore search and tabs; stable pages include the entire grouped history', async () => {
    await seed('CONFIRMED', 'Ana');
    await seed('CONFIRMED', 'Bob');
    const all = await get('?pageSize=1').expect(200);
    const next = await get('?pageSize=1&page=2').expect(200);
    expect(body(all).players[0].key).not.toBe(body(next).players[0].key);
    const noMatch = await get('?search=nobody&tab=frequent').expect(200);
    expect(body(noMatch).total).toBe(0);
    expect(body(noMatch).stats).toEqual(body(all).stats);
  });
  it('venue staff may read, other venue and tenant cannot; no other venue rows', async () => {
    await seed();
    await get('', staff).expect(200);
    await get('', foreign).expect(403);
    const other = await f.createVenue(tenantId);
    const scoped = await f.signUp(app);
    await f.addMember(scoped.userId, tenantId, 'STAFF', other.id);
    await get('', scoped).expect(403);
    const otherCourt = await f.createCourt(other.id);
    await f.seedReservation({
      userId: foreign.userId,
      venueId: other.id,
      courtId: otherCourt.id,
      status: 'CONFIRMED',
      start: new Date(Date.now() - 7200000),
      end: new Date(Date.now() - 3600000),
    });
    const r = await get().expect(200);
    expect(body(r).players).toHaveLength(1);
  });
  it('CSV exports the entire filtered set with formula escaping', async () => {
    await seed('CONFIRMED', '=SUM(1)');
    const r = await get('/export?search=SUM').expect(200);
    expect(r.headers['content-type']).toContain('text/csv');
    expect(r.text).toContain("'=SUM(1)");
  });
  it('validates pagination and tab', async () => {
    await get('?page=0').expect(400);
    await get('?pageSize=1000').expect(400);
    await get('?tab=invalid').expect(400);
  });
});
