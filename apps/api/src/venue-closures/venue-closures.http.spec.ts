import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import type {
  VenueAvailabilityResponse,
  VenueClosure,
  VenueClosureConflict,
  VenueScheduleResponse,
} from '@workspace/shared';
import { WEEKDAY_KEYS, localParts } from '../court-book/booking-rules';
import type { Weekday } from '../generated/prisma/client';
import { localSlot } from '../test-support/booking-times';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

function slotState(
  body: VenueAvailabilityResponse,
  courtId: string,
  minute: number,
) {
  return body.courts
    .find((court) => court.courtId === courtId)
    ?.slots.find((slot) => slot.startMinute === minute)?.state;
}

describeIfDb('Venue closures HTTP (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let staff: HttpTestSession;
  let player: HttpTestSession;
  let venueId: string;
  let slug: string;
  let firstCourtId: string;
  let secondCourtId: string;

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    [staff, player] = await Promise.all([
      fixtures.signUp(app, { name: 'Closure Staff' }),
      fixtures.signUp(app, { name: 'Closure Player' }),
    ]);
    await fixtures.verifyEmail(player.userId);
    const tenant = await fixtures.createTenant('ACTIVE');
    await fixtures.addMember(staff.userId, tenant.id, 'STAFF');
    const venue = await fixtures.createBookingReadyVenue(tenant.id, {
      timezone: 'Asia/Manila',
    });
    venueId = venue.id;
    slug = (
      await fixtures.db.venue.findUniqueOrThrow({
        where: { id: venueId },
        select: { slug: true },
      })
    ).slug;
    firstCourtId = (await fixtures.createCourt(venueId)).id;
    secondCourtId = (await fixtures.createCourt(venueId)).id;
    await fixtures.setBookingSettings(venueId, {
      minDurationHours: 1,
      maxDurationHours: 8,
      horizonDays: 60,
      startAlignment: 'HOUR',
      hours: WEEKDAY_KEYS.map((day) => ({
        weekday: day.toUpperCase() as Weekday,
        opensAtMinute: 360,
        closesAtMinute: 0,
      })),
    });
  });

  afterAll(() => teardownHttpSuite(app, fixtures));

  it('enforces access, closes only selected courts, rejects booking conflicts, and reopens on removal', async () => {
    const start = localSlot('Asia/Manila', 2, 600);
    const local = localParts(start, 'Asia/Manila');
    const date = `${local.year}-${String(local.month).padStart(2, '0')}-${String(local.day).padStart(2, '0')}`;
    const url = `/v1/venues/${venueId}/closures`;
    const body = {
      scope: 'COURTS',
      courtIds: [firstCourtId],
      reason: 'MAINTENANCE',
      note: 'Resurfacing',
      localDate: date,
      allDay: false,
      startTime: '10:00',
      endTime: '11:00',
    };
    await request(app.getHttpServer() as Server)
      .post(url)
      .send(body)
      .expect(401);
    await request(app.getHttpServer() as Server)
      .post(url)
      .set('Cookie', player.cookie)
      .send(body)
      .expect(403);
    const created = await request(app.getHttpServer() as Server)
      .post(url)
      .set('Cookie', staff.cookie)
      .send(body)
      .expect(201);
    const closureId = (created.body as unknown as VenueClosure).id;

    const schedule = await request(app.getHttpServer() as Server)
      .get(`/v1/venues/${venueId}/schedule?from=${date}&to=${date}`)
      .set('Cookie', staff.cookie)
      .expect(200);
    const scheduleBody = schedule.body as unknown as VenueScheduleResponse;
    expect(scheduleBody.days[0].closures).toMatchObject([
      { id: closureId, courtIds: [firstCourtId] },
    ]);

    const availability = await request(app.getHttpServer() as Server)
      .get(`/v1/public/venues/${slug}/availability?date=${date}`)
      .expect(200);
    const availabilityBody =
      availability.body as unknown as VenueAvailabilityResponse;
    expect(slotState(availabilityBody, firstCourtId, 600)).toBe('closed');
    expect(slotState(availabilityBody, secondCourtId, 600)).toBe('available');

    await request(app.getHttpServer() as Server)
      .post('/v1/reservations')
      .set('Cookie', player.cookie)
      .set('X-Venue-Id', venueId)
      .send({
        items: [
          {
            courtId: firstCourtId,
            start: start.toISOString(),
            durationHours: 1,
          },
        ],
      })
      .expect(409);

    const booking = await fixtures.seedReservation({
      userId: player.userId,
      venueId,
      courtId: firstCourtId,
      status: 'CONFIRMED',
      start: new Date(+start + 3_600_000),
      end: new Date(+start + 7_200_000),
    });
    const conflict = await request(app.getHttpServer() as Server)
      .patch(`${url}/${closureId}`)
      .set('Cookie', staff.cookie)
      .send({ ...body, endTime: '12:00' })
      .expect(409);
    const conflictBody = conflict.body as unknown as VenueClosureConflict;
    expect(conflictBody.code).toBe('CLOSURE_BOOKING_CONFLICT');
    expect(conflictBody.references).toContain(booking.reference);

    await request(app.getHttpServer() as Server)
      .delete(`${url}/${closureId}`)
      .set('Cookie', staff.cookie)
      .expect(200);
    const reopened = await request(app.getHttpServer() as Server)
      .get(`/v1/public/venues/${slug}/availability?date=${date}`)
      .expect(200);
    const reopenedBody = reopened.body as unknown as VenueAvailabilityResponse;
    expect(slotState(reopenedBody, firstCourtId, 600)).toBe('available');
  });

  it('applies a full-day venue closure to courts added afterward', async () => {
    const start = localSlot('Asia/Manila', 4, 600);
    const local = localParts(start, 'Asia/Manila');
    const date = `${local.year}-${String(local.month).padStart(2, '0')}-${String(local.day).padStart(2, '0')}`;
    const created = await request(app.getHttpServer() as Server)
      .post(`/v1/venues/${venueId}/closures`)
      .set('Cookie', staff.cookie)
      .send({
        scope: 'VENUE',
        courtIds: [],
        reason: 'HOLIDAY',
        localDate: date,
        allDay: true,
      })
      .expect(201);
    expect((created.body as unknown as VenueClosure).scope).toBe('VENUE');
    const addedCourt = await fixtures.createCourt(venueId);
    const response = await request(app.getHttpServer() as Server)
      .get(`/v1/public/venues/${slug}/availability?date=${date}`)
      .expect(200);
    const body = response.body as unknown as VenueAvailabilityResponse;
    expect(slotState(body, firstCourtId, 600)).toBe('closed');
    expect(slotState(body, secondCourtId, 600)).toBe('closed');
    expect(slotState(body, addedCourt.id, 600)).toBe('closed');
  });
});
