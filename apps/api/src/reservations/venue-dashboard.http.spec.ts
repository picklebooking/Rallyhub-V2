import type { INestApplication } from '@nestjs/common';
import type {
  VenueDashboardResponse,
  VenuePulseResponse,
} from '@workspace/shared';
import type { Server } from 'node:http';
import { WEEKDAY_KEYS, localParts } from '../court-book/booking-rules';
import { localSlot } from '../test-support/booking-times';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';
import type { Weekday } from '../generated/prisma/client';
import request from 'supertest';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

function dashboardResponseBody(body: unknown): VenueDashboardResponse {
  return body as VenueDashboardResponse;
}

describeIfDb('Venue dashboard HTTP (requires TEST_DATABASE_URL)', () => {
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
      fixtures.signUp(app, { name: 'Dashboard Staff' }),
      fixtures.signUp(app, { name: 'Dashboard Player' }),
      fixtures.signUp(app, { name: 'Scoped Staff' }),
    ]);
    tenantId = (await fixtures.createTenant('ACTIVE')).id;
    const scopedVenue = await fixtures.createVenue(tenantId, {
      timezone: 'Asia/Manila',
    });
    scopedVenueId = scopedVenue.id;
    await fixtures.addMember(staff.userId, tenantId, 'STAFF');
    await fixtures.addMember(
      scopedStaff.userId,
      tenantId,
      'STAFF',
      scopedVenueId,
    );
  });

  afterAll(() => teardownHttpSuite(app, fixtures));

  function dateAndStart(): { date: string; start: Date } {
    const start = localSlot('Asia/Manila', 2, 600);
    const local = localParts(start, 'Asia/Manila');
    return {
      date: `${local.year}-${String(local.month).padStart(2, '0')}-${String(local.day).padStart(2, '0')}`,
      start,
    };
  }

  async function createDashboardVenue(): Promise<{
    venueId: string;
    activeCourtId: string;
    maintenanceCourtId: string;
  }> {
    const venue = await fixtures.createVenue(tenantId, {
      timezone: 'Asia/Manila',
    });
    const activeCourt = await fixtures.createCourt(venue.id, 'ACTIVE');
    const maintenanceCourt = await fixtures.createCourt(
      venue.id,
      'MAINTENANCE',
    );
    await fixtures.setBookingSettings(venue.id, {
      minDurationHours: 1,
      maxDurationHours: 8,
      horizonDays: 60,
      startAlignment: 'HOUR',
      hours: WEEKDAY_KEYS.map((day) => ({
        weekday: day.toUpperCase() as Weekday,
        opensAtMinute: 360,
        closesAtMinute: 1320,
      })),
    });
    return {
      venueId: venue.id,
      activeCourtId: activeCourt.id,
      maintenanceCourtId: maintenanceCourt.id,
    };
  }

  const dashboard = (venueId: string, date?: string, cookie?: string) => {
    const path = `/v1/venues/${venueId}/dashboard${date ? `?date=${date}` : ''}`;
    const agent = request(app.getHttpServer() as Server).get(path);
    return cookie ? agent.set('Cookie', cookie) : agent;
  };

  it('requires a session and managed-venue access', async () => {
    const venue = await createDashboardVenue();
    const { date } = dateAndStart();
    await dashboard(venue.venueId, date).expect(401);
    await dashboard(venue.venueId, date, player.cookie).expect(403);
  });

  it('denies venue-scoped staff access to a different venue', async () => {
    const venue = await createDashboardVenue();
    const { date } = dateAndStart();
    await dashboard(venue.venueId, date, scopedStaff.cookie).expect(403);
  });

  it('returns the selected day KPIs, court blocks, and seven local revenue days', async () => {
    const venue = await createDashboardVenue();
    const { date, start } = dateAndStart();
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venue.venueId,
      courtId: venue.activeCourtId,
      status: 'CONFIRMED',
      start,
      end: new Date(+start + 3_600_000),
    });
    const submitted = await fixtures.seedReservation({
      userId: player.userId,
      venueId: venue.venueId,
      courtId: venue.activeCourtId,
      status: 'PAYMENT_SUBMITTED',
      start: new Date(+start + 3_600_000),
      end: new Date(+start + 7_200_000),
    });
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venue.venueId,
      courtId: venue.activeCourtId,
      status: 'AWAITING_PAYMENT',
      holdExpiresAt: new Date(Date.now() + 3_600_000),
      start: new Date(+start + 7_200_000),
      end: new Date(+start + 10_800_000),
    });
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venue.venueId,
      courtId: venue.maintenanceCourtId,
      status: 'AWAITING_PAYMENT',
      holdExpiresAt: new Date(Date.now() - 1),
      start: new Date(+start + 10_800_000),
      end: new Date(+start + 14_400_000),
    });
    await fixtures.db.reservation.update({
      where: { reference: submitted.reference },
      data: { submittedAt: new Date(Date.now() - 12 * 60_000) },
    });

    const response = await dashboard(venue.venueId, date, staff.cookie).expect(
      200,
    );
    const body = dashboardResponseBody(response.body);
    expect(body).toMatchObject({
      date,
      timezone: 'Asia/Manila',
      openWindow: { startMinute: 360, endMinute: 1320 },
      kpis: {
        revenue: '800.00',
        bookings: { total: 3, confirmed: 1, notYetPaid: 2 },
        paymentsToVerify: { count: 1 },
      },
    });
    expect(body.kpis.paymentsToVerify.oldestWaitingMinutes).toEqual(
      expect.any(Number),
    );
    expect(body.courts).toHaveLength(2);
    expect(
      body.courts.find((court) => court.courtId === venue.activeCourtId)
        ?.blocks,
    ).toHaveLength(3);
    expect(
      body.courts.find((court) => court.courtId === venue.maintenanceCourtId)
        ?.blocks,
    ).toHaveLength(0);
    expect(body.revenueByDay).toHaveLength(7);
    expect(body.revenueByDay.at(-1)).toEqual({
      date,
      revenue: '800.00',
    });
    expect(JSON.stringify(body)).not.toMatch(
      /playerEmail|proof|qrUrl|joinToken/i,
    );
  });

  it('rejects malformed and unreal local dates', async () => {
    const venue = await createDashboardVenue();
    await dashboard(venue.venueId, '2026-02-30', staff.cookie).expect(400);
    await dashboard(venue.venueId, '2026-2-3', staff.cookie).expect(400);
  });

  it('defaults to venue-local today and reports a venue without settings as closed', async () => {
    const venue = await fixtures.createVenue(tenantId, {
      timezone: 'Asia/Manila',
    });
    const court = await fixtures.createCourt(venue.id);
    const localToday = localParts(new Date(), 'Asia/Manila');
    const date = `${localToday.year}-${String(localToday.month).padStart(2, '0')}-${String(localToday.day).padStart(2, '0')}`;
    const response = await dashboard(venue.id, undefined, staff.cookie).expect(
      200,
    );
    const body = dashboardResponseBody(response.body);
    expect(body).toMatchObject({
      date,
      timezone: 'Asia/Manila',
      openWindow: null,
      kpis: {
        courtHoursOpen: 0,
        utilization: null,
      },
    });
    expect(body.courts).toMatchObject([
      {
        courtId: court.id,
        status: 'ACTIVE',
        blocks: [],
      },
    ]);
    expect(typeof body.courts[0]?.name).toBe('string');
  });

  it('matches the schedule blocking rule for reservation status and hold expiry', async () => {
    const venue = await createDashboardVenue();
    const { date, start } = dateAndStart();
    const statuses = [
      'AWAITING_PAYMENT',
      'PAYMENT_SUBMITTED',
      'CONFIRMED',
      'CANCELLED',
      'EXPIRED',
    ] as const;
    const expected = new Set<string>();
    let index = 0;
    for (const status of statuses) {
      for (const expiresInFuture of [false, true]) {
        const result = await fixtures.seedReservation({
          userId: player.userId,
          venueId: venue.venueId,
          courtId: venue.activeCourtId,
          status,
          holdExpiresAt: expiresInFuture
            ? new Date(Date.now() + 3_600_000)
            : new Date(Date.now() - 1),
          start: new Date(+start + index * 3_600_000),
          end: new Date(+start + (index + 1) * 3_600_000),
        });
        if (
          status === 'PAYMENT_SUBMITTED' ||
          status === 'CONFIRMED' ||
          (status === 'AWAITING_PAYMENT' && expiresInFuture)
        )
          expected.add(result.reference);
        index += 1;
      }
    }
    const response = await dashboard(venue.venueId, date, staff.cookie).expect(
      200,
    );
    const body = dashboardResponseBody(response.body);
    const actual = body.courts.flatMap((court) =>
      court.blocks.map((block) => block.reference),
    );
    expect(new Set(actual)).toEqual(expected);
  });
  describe('pulse', () => {
    const pulse = (venueId: string, cookie?: string) => {
      const agent = request(app.getHttpServer() as Server).get(
        `/v1/venues/${venueId}/dashboard/pulse`,
      );
      return cookie ? agent.set('Cookie', cookie) : agent;
    };

    it('requires a session and managed-venue access', async () => {
      const venue = await createDashboardVenue();
      await pulse(venue.venueId).expect(401);
      await pulse(venue.venueId, player.cookie).expect(403);
      await pulse(venue.venueId, scopedStaff.cookie).expect(403);
    });

    it('totals confirmed revenue for the month so far and counts unconfirmed bookings as awaiting', async () => {
      const venue = await createDashboardVenue();
      const start = localSlot('Asia/Manila', 0, 60);
      await fixtures.seedReservation({
        userId: player.userId,
        venueId: venue.venueId,
        courtId: venue.activeCourtId,
        status: 'CONFIRMED',
        start,
        end: new Date(+start + 3_600_000),
      });
      await fixtures.seedReservation({
        userId: player.userId,
        venueId: venue.venueId,
        courtId: venue.activeCourtId,
        status: 'PAYMENT_SUBMITTED',
        start: new Date(+start + 3_600_000),
        end: new Date(+start + 7_200_000),
      });

      const body = (await pulse(venue.venueId, staff.cookie).expect(200))
        .body as VenuePulseResponse;
      const local = localParts(new Date(), 'Asia/Manila');
      expect(body).toMatchObject({
        timezone: 'Asia/Manila',
        revenue: '800.00',
        previousRevenue: '0.00',
        deltaPercent: null,
        elapsedDays: local.day,
      });
      expect(body.daily).toHaveLength(local.day);
      expect(body.daily.at(-1)?.revenue).toBe('800.00');
      expect(body.awaiting.count).toBeGreaterThanOrEqual(1);
      expect(JSON.stringify(body)).not.toMatch(/playerEmail|proof|qrUrl/i);
    });
  });
});
