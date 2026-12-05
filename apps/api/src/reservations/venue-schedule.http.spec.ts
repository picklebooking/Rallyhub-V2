import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { VenueScheduleResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { WEEKDAY_KEYS, localParts } from '../court-book/booking-rules';
import type { Weekday } from '../generated/prisma/client';
import { ReservationsRepository } from './reservations.repository';
import { localSlot } from '../test-support/booking-times';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

function scheduleResponse(body: unknown): VenueScheduleResponse {
  return body as VenueScheduleResponse;
}

function localDate(instant: Date): string {
  const parts = localParts(instant, 'Asia/Manila');
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

describeIfDb('Venue schedule range HTTP (requires TEST_DATABASE_URL)', () => {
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
      fixtures.signUp(app, { name: 'Schedule Staff' }),
      fixtures.signUp(app, { name: 'Schedule Player' }),
      fixtures.signUp(app, { name: 'Schedule Scoped Staff' }),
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

  async function readyVenue(): Promise<{
    venueId: string;
    courtId: string;
  }> {
    const venue = await fixtures.createVenue(tenantId, {
      timezone: 'Asia/Manila',
    });
    const court = await fixtures.createCourt(venue.id);
    await fixtures.setBookingSettings(venue.id, {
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
    return { venueId: venue.id, courtId: court.id };
  }

  function get(venueId: string, query: string, cookie?: string) {
    const agent = request(app.getHttpServer() as Server).get(
      `/v1/venues/${venueId}/schedule${query ? `?${query}` : ''}`,
    );
    return cookie ? agent.set('Cookie', cookie) : agent;
  }

  it('requires a session and managed-venue access', async () => {
    const venue = await readyVenue();
    const start = localSlot('Asia/Manila', 2, 600);
    const range = `from=${localDate(start)}&to=${localDate(start)}`;
    await get(venue.venueId, range).expect(401);
    await get(venue.venueId, range, player.cookie).expect(403);
    await get(venue.venueId, range, scopedStaff.cookie).expect(403);
  });

  it('returns inclusive dates in venue time and queries the schedule range once', async () => {
    const venue = await readyVenue();
    const firstStart = localSlot('Asia/Manila', 2, 1380);
    const secondStart = localSlot('Asia/Manila', 3, 600);
    const firstDate = localDate(firstStart);
    const secondDate = localDate(secondStart);
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venue.venueId,
      courtId: venue.courtId,
      status: 'CONFIRMED',
      start: firstStart,
      end: new Date(+firstStart + 3_600_000),
    });
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venue.venueId,
      courtId: venue.courtId,
      status: 'CONFIRMED',
      start: secondStart,
      end: new Date(+secondStart + 3_600_000),
    });
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venue.venueId,
      courtId: venue.courtId,
      status: 'AWAITING_PAYMENT',
      holdExpiresAt: new Date(Date.now() - 1),
      start: new Date(+secondStart + 3_600_000),
      end: new Date(+secondStart + 7_200_000),
    });

    const repository = app.get(ReservationsRepository);
    const querySpy = jest.spyOn(repository, 'listDashboardSchedules');
    const response = await get(
      venue.venueId,
      `from=${firstDate}&to=${secondDate}`,
      staff.cookie,
    ).expect(200);
    expect(querySpy).toHaveBeenCalledTimes(1);
    querySpy.mockRestore();

    const body = scheduleResponse(response.body);
    expect(body.timezone).toBe('Asia/Manila');
    expect(body.days.map((day) => day.date)).toEqual([firstDate, secondDate]);
    expect(body.days[0]?.courts[0]?.blocks).toHaveLength(1);
    expect(body.days[0]?.courts[0]?.blocks[0]?.start).toBe(
      firstStart.toISOString(),
    );
    expect(body.days[1]?.courts[0]?.blocks).toHaveLength(1);
    expect(body.days[1]?.courts[0]?.blocks[0]?.start).toBe(
      secondStart.toISOString(),
    );
    expect(body.days[0]?.openWindow).toEqual({
      startMinute: 360,
      endMinute: 0,
    });
  });

  it('rejects missing, reversed, invalid, and more-than-14-day ranges', async () => {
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
  it('includeCancelled returns separate guest blocks without changing live blocks or availability', async () => {
    const { venueId, courtId } = await readyVenue();
    const start = localSlot('Asia/Manila', 2, 600);
    const date = localDate(start);
    const cancelled = await fixtures.seedReservation({
      venueId,
      courtId,
      userId: player.userId,
      status: 'CANCELLED',
      start,
      end: new Date(+start + 3600000),
    });
    await fixtures.db.reservation.update({
      where: { reference: cancelled.reference },
      data: { userId: null, source: 'MANUAL', guestName: 'Cancelled Guest' },
    });
    await fixtures.db.courtSchedule.updateMany({
      where: { reservation: { reference: cancelled.reference } },
      data: { isVacant: true },
    });
    await fixtures.seedReservation({
      venueId,
      courtId,
      userId: player.userId,
      status: 'EXPIRED',
      start,
      end: new Date(+start + 3600000),
    });
    const query = `from=${date}&to=${date}`;
    const normal = scheduleResponse(
      (await get(venueId, query, staff.cookie).expect(200)).body,
    );
    expect(normal.days[0]?.courts[0]).not.toHaveProperty('cancelledBlocks');
    const included = scheduleResponse(
      (
        await get(
          venueId,
          `${query}&includeCancelled=true`,
          staff.cookie,
        ).expect(200)
      ).body,
    );
    expect(included.days[0]?.courts[0]?.blocks).toEqual(
      normal.days[0]?.courts[0]?.blocks,
    );
    expect(included.days[0]?.courts[0]?.cancelledBlocks).toEqual([
      expect.objectContaining({
        reference: cancelled.reference,
        status: 'CANCELLED',
        playerName: 'Cancelled Guest',
      }),
    ]);
    expect(
      scheduleResponse(
        (
          await get(
            venueId,
            `${query}&includeCancelled=false`,
            staff.cookie,
          ).expect(200)
        ).body,
      ),
    ).toEqual(normal);
    await get(venueId, `${query}&includeCancelled=true`, player.cookie).expect(
      403,
    );
    await get(venueId, `${query}&includeCancelled=maybe`, staff.cookie).expect(
      400,
    );
  });
});
