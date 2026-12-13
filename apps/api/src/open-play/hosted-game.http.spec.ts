import { WEEKDAY_KEYS, type WeekdayEnum } from '../court-book/booking-rules';
import type { Server } from 'node:http';
import type {
  CreateHostedGameResponse,
  ListVenueReservationsResponse,
  OpenPlayByTokenResponse,
} from '@workspace/shared';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';
const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Hosted game HTTP', () => {
  let app: INestApplication;
  let f: HttpFixtures;
  let owner: HttpTestSession;
  let foreign: HttpTestSession;
  let venueId: string;
  let courtId: string;
  let tenantId: string;
  const start = localSlot('Asia/Manila', 2, 960).toISOString();
  beforeAll(async () => {
    app = await createHttpTestApp();
    f = new HttpFixtures();
    owner = await f.signUp(app);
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
    venueId = (await f.createVenue(tenantId, { status: 'ACTIVE' })).id;
    courtId = (await f.createCourt(venueId)).id;
  });
  afterAll(() => teardownHttpSuite(app, f));
  const create = (overrides = {}, user = owner) =>
    request(app.getHttpServer() as Server)
      .post(`/v1/venues/${venueId}/open-play`)
      .set('Cookie', user.cookie)
      .send({
        courtId,
        start,
        durationHours: 1,
        capacity: 4,
        isPublic: true,
        ...overrides,
      });
  it('creates a zero-total confirmed hosted game with no rate or booker, and blocks overlap', async () => {
    const r = await create().expect(201);
    const b = await f.db.courtBooking.findUniqueOrThrow({
      where: { id: (r.body as CreateHostedGameResponse).bookingId },
      include: { reservation: true, openPlaySeats: true },
    });
    expect(b.isVenueHosted).toBe(true);
    expect(b.userId).toBeNull();
    expect(b.totalPrice?.toString()).toBe('0');
    expect(b.reservation?.status).toBe('CONFIRMED');
    expect(b.reservation?.total.toString()).toBe('0');
    expect(b.reservation?.guestName).toBeNull();
    expect(b.openPlaySeats).toHaveLength(0);
    await create().expect(409);
  });
  it('bookings list and CSV identify hosted allocation as no charge', async () => {
    await create().expect(201);
    const list = await request(app.getHttpServer() as Server)
      .get(`/v1/venues/${venueId}/reservations`)
      .set('Cookie', owner.cookie)
      .expect(200);
    expect(
      (list.body as ListVenueReservationsResponse).reservations[0],
    ).toMatchObject({
      isVenueHosted: true,
      isPaid: true,
      player: { name: 'Venue-hosted Open Play' },
    });
    const csv = await request(app.getHttpServer() as Server)
      .get(`/v1/venues/${venueId}/reservations/export`)
      .set('Cookie', owner.cookie)
      .expect(200);
    expect(csv.text).toContain('Venue-hosted Open Play');
    expect(csv.text).toContain('No charge');
  });
  it('two concurrent creates result in one game', async () => {
    const results = await Promise.all([create(), create()]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });
  it.each([1, 65])('rejects capacity %s', async (capacity) => {
    await create({ capacity }).expect(400);
  });
  it('rejects a past time and foreign court', async () => {
    await create({
      start: new Date(Date.now() - 3600000).toISOString(),
    }).expect(400);
    const otherVenue = (await f.createVenue(tenantId, { status: 'ACTIVE' })).id;
    const otherCourt = (await f.createCourt(otherVenue)).id;
    await create({ courtId: otherCourt }).expect(409);
    const closure = await f.db.venueClosure.create({
      data: {
        venueId,
        scope: 'VENUE',
        reason: 'MAINTENANCE',
        localDate: start.slice(0, 10),
        allDay: false,
        startsAt: new Date(start),
        endsAt: new Date(+new Date(start) + 3600000),
        createdById: owner.userId,
        updatedById: owner.userId,
      },
    });
    await create().expect(409);
    await f.db.venueClosure.update({
      where: { id: closure.id, venueId },
      data: { removedAt: new Date() },
    });
    await f.setBookingSettings(venueId, {
      minDurationHours: 1,
      maxDurationHours: 24,
      horizonDays: 90,
      startAlignment: 'HOUR',
      hours: WEEKDAY_KEYS.map((day) => ({
        weekday: day.toUpperCase() as WeekdayEnum,
        opensAtMinute: 600,
        closesAtMinute: 660,
      })),
    });
    await create().expect(400);
  });
  it('other tenant owner and same-tenant other-venue staff cannot create', async () => {
    await create({}, foreign).expect(403);
    const staff = await f.signUp(app);
    await f.addMember(
      staff.userId,
      tenantId,
      'STAFF',
      (await f.createVenue(tenantId)).id,
    );
    await create({}, staff).expect(403);
  });
  it('public host is the venue and all capacity is joinable', async () => {
    const r = await create().expect(201);
    const b = await f.db.courtBooking.findUniqueOrThrow({
      where: { id: (r.body as CreateHostedGameResponse).bookingId },
    });
    const game = await request(app.getHttpServer() as Server)
      .get(`/v1/open-play/join/${b.openPlayJoinToken}`)
      .expect(200);
    expect((game.body as OpenPlayByTokenResponse).listing.host.isVenue).toBe(
      true,
    );
    expect((game.body as OpenPlayByTokenResponse).listing.confirmedSeats).toBe(
      0,
    );
    await request(app.getHttpServer() as Server)
      .post(`/v1/open-play/join/${b.openPlayJoinToken}`)
      .set('Cookie', foreign.cookie)
      .expect(201);
    expect(await f.db.openPlaySeat.count({ where: { bookingId: b.id } })).toBe(
      1,
    );
    await request(app.getHttpServer() as Server)
      .post(`/v1/venues/${venueId}/open-play/${b.id}/cancel`)
      .set('Cookie', owner.cookie)
      .expect(204);
    await request(app.getHttpServer() as Server)
      .get(`/v1/open-play/join/${b.openPlayJoinToken}`)
      .expect(404);
    expect(
      (
        await f.db.reservation.findUniqueOrThrow({
          where: { id: b.reservationId! },
        })
      ).status,
    ).toBe('CANCELLED');
    await create().expect(201);
  });
});
