import type { INestApplication } from '@nestjs/common';
import type { VenueOpenPlayResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { localParts } from '../court-book/booking-rules';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

function response(body: unknown): VenueOpenPlayResponse {
  return body as VenueOpenPlayResponse;
}

function localDate(instant: Date): string {
  const parts = localParts(instant, 'Asia/Manila');
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

describeIfDb('Venue Open Play HTTP (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let tenantId: string;
  let staff: HttpTestSession;
  let player: HttpTestSession;
  let scopedStaff: HttpTestSession;
  let scopedVenueId: string;

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    [staff, player, scopedStaff] = await Promise.all([
      fixtures.signUp(app, { name: 'Open Play Staff' }),
      fixtures.signUp(app, { name: 'Open Play Host' }),
      fixtures.signUp(app, { name: 'Other Venue Staff' }),
    ]);
    tenantId = (await fixtures.createTenant('ACTIVE')).id;
    scopedVenueId = (await fixtures.createVenue(tenantId)).id;
    await fixtures.addMember(staff.userId, tenantId, 'STAFF');
    await fixtures.addMember(
      scopedStaff.userId,
      tenantId,
      'STAFF',
      scopedVenueId,
    );
  });

  afterAll(() => teardownHttpSuite(app, fixtures));

  async function readyVenue(): Promise<{ venueId: string; courtId: string }> {
    const venue = await fixtures.createVenue(tenantId, {
      timezone: 'Asia/Manila',
    });
    const court = await fixtures.createCourt(venue.id);
    return { venueId: venue.id, courtId: court.id };
  }

  async function seedOpenPlay(
    venueId: string,
    courtId: string,
    start: Date,
    options: { isPublic?: boolean; active?: boolean; seats?: number } = {},
  ): Promise<string> {
    const end = new Date(+start + 3_600_000);
    const { reference } = await fixtures.seedReservation({
      userId: player.userId,
      venueId,
      courtId,
      status: 'CONFIRMED',
      start,
      end,
    });
    const booking = await fixtures.db.courtBooking.findUniqueOrThrow({
      where: { referenceId: reference },
      select: { id: true },
    });
    await fixtures.db.courtBooking.update({
      where: { id: booking.id },
      data: {
        isOpenPlay: true,
        isOpenPlayPublic: options.isPublic ?? false,
        isActive: options.active ?? true,
        openPlayCapacity: 8,
        openPlayJoinToken: `test-token-${booking.id}`,
      },
    });
    const seatCount = options.seats ?? 1;
    for (let index = 0; index < seatCount; index += 1) {
      const userId = index === 0 ? player.userId : staff.userId;
      await fixtures.db.openPlaySeat.create({
        data: { bookingId: booking.id, userId, isBooker: index === 0 },
      });
    }
    return booking.id;
  }

  function get(venueId: string, query: string, cookie?: string) {
    const agent = request(app.getHttpServer() as Server).get(
      `/v1/venues/${venueId}/open-play${query ? `?${query}` : ''}`,
    );
    return cookie ? agent.set('Cookie', cookie) : agent;
  }

  it('staff cancel removes seats/token but preserves player reservation and occupancy; duplicate is conflict', async () => {
    const v = await readyVenue();
    const start = localSlot('Asia/Manila', 3, 600);
    const id = await seedOpenPlay(v.venueId, v.courtId, start, { seats: 2 });
    const before = await fixtures.db.courtBooking.findUniqueOrThrow({
      where: { id },
      include: { reservation: true },
    });
    const cancel = () =>
      request(app.getHttpServer() as Server)
        .post(`/v1/venues/${v.venueId}/open-play/${id}/cancel`)
        .set('Cookie', staff.cookie);
    await cancel().expect(204);
    await cancel().expect(409);
    const after = await fixtures.db.courtBooking.findUniqueOrThrow({
      where: { id },
      include: { reservation: true },
    });
    expect(after.isActive).toBe(before.isActive);
    expect(after.totalPrice).toEqual(before.totalPrice);
    expect(after.isPaid).toBe(before.isPaid);
    expect(after.reservation?.status).toBe(before.reservation?.status);
    expect(after.openPlayJoinToken).toBeNull();
    expect(after.openPlayCancelledAt).not.toBeNull();
    expect(
      await fixtures.db.openPlaySeat.count({ where: { bookingId: id } }),
    ).toBe(0);
    const result = await get(
      v.venueId,
      `from=${localDate(start)}&to=${localDate(start)}`,
      staff.cookie,
    ).expect(200);
    expect(response(result.body).games.some((g) => g.bookingId === id)).toBe(
      false,
    );
    expect(
      response(result.body).cancelled.some((g) => g.bookingId === id),
    ).toBe(true);
  });
  it('staff cancel rejects a game that has started and a booking from another venue', async () => {
    const v = await readyVenue();
    const id = await seedOpenPlay(
      v.venueId,
      v.courtId,
      new Date(Date.now() - 1000),
    );
    await request(app.getHttpServer() as Server)
      .post(`/v1/venues/${v.venueId}/open-play/${id}/cancel`)
      .set('Cookie', staff.cookie)
      .expect(409);
    await request(app.getHttpServer() as Server)
      .post(`/v1/venues/${scopedVenueId}/open-play/${id}/cancel`)
      .set('Cookie', staff.cookie)
      .expect(404);
  });

  it('requires a session and venue manager access', async () => {
    const venue = await readyVenue();
    const date = localDate(localSlot('Asia/Manila', 2, 600));
    const query = `from=${date}&to=${date}`;
    await get(venue.venueId, query).expect(401);
    await get(venue.venueId, query, player.cookie).expect(403);
    await get(venue.venueId, query, scopedStaff.cookie).expect(403);
  });

  it('includes private confirmed games, excludes inactive and out-of-range games, and returns only safe fields', async () => {
    const venue = await readyVenue();
    const firstStart = localSlot('Asia/Manila', 3, 600);
    const secondStart = localSlot('Asia/Manila', 3, 720);
    const laterStart = localSlot('Asia/Manila', 3, 840);
    const outsideStart = localSlot('Asia/Manila', 4, 600);
    const activeId = await seedOpenPlay(
      venue.venueId,
      venue.courtId,
      firstStart,
      { seats: 2 },
    );
    await seedOpenPlay(venue.venueId, venue.courtId, secondStart, {
      active: false,
    });
    const laterId = await seedOpenPlay(
      venue.venueId,
      venue.courtId,
      laterStart,
      { isPublic: true },
    );
    await seedOpenPlay(venue.venueId, venue.courtId, outsideStart);

    const date = localDate(firstStart);
    const result = await get(
      venue.venueId,
      `from=${date}&to=${date}`,
      staff.cookie,
    ).expect(200);
    const body = response(result.body);
    const court = await fixtures.db.court.findUniqueOrThrow({
      where: { id: venue.courtId },
      select: { name: true },
    });
    expect(body.timezone).toBe('Asia/Manila');
    expect(body.games).toEqual([
      {
        bookingId: activeId,
        start: firstStart.toISOString(),
        end: new Date(+firstStart + 3_600_000).toISOString(),
        court: { id: venue.courtId, name: court.name },
        capacity: 8,
        confirmedSeats: 2,
        isPublic: false,
        hostName: 'Open Play Host',
        isVenueHosted: false,
      },
      {
        bookingId: laterId,
        start: laterStart.toISOString(),
        end: new Date(+laterStart + 3_600_000).toISOString(),
        court: { id: venue.courtId, name: court.name },
        capacity: 8,
        confirmedSeats: 1,
        isPublic: true,
        hostName: 'Open Play Host',
        isVenueHosted: false,
      },
    ]);
    expect(JSON.stringify(body)).not.toContain('openPlayJoinToken');
    expect(JSON.stringify(body)).not.toContain('test-token-');
    expect(JSON.stringify(body)).not.toContain('email');
  });

  it('requires valid venue-local date ranges of at most 14 days', async () => {
    const venue = await readyVenue();
    await get(venue.venueId, '', staff.cookie).expect(400);
    await get(
      venue.venueId,
      'from=2026-12-03&to=2026-12-02',
      staff.cookie,
    ).expect(400);
    await get(
      venue.venueId,
      'from=2026-02-30&to=2026-03-01',
      staff.cookie,
    ).expect(400);
    await get(
      venue.venueId,
      'from=2026-12-01&to=2026-12-15',
      staff.cookie,
    ).expect(400);
  });
});
