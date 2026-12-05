import { jest } from '@jest/globals';
import { ReservationExportSettings } from './reservation-export-settings';
import { ReservationsRepository } from './reservations.repository';
import type { INestApplication } from '@nestjs/common';
import type {
  ListVenueReservationsResponse,
  VenueScheduleResponse,
} from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { localParts } from '../court-book/booking-rules';
import { localSlot } from '../test-support/booking-times';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

function listResponse(body: unknown): ListVenueReservationsResponse {
  return body as ListVenueReservationsResponse;
}

function localDate(instant: Date): string {
  const parts = localParts(instant, 'Asia/Manila');
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

describeIfDb(
  'Venue reservations list HTTP (requires TEST_DATABASE_URL)',
  () => {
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
        fixtures.signUp(app, { name: 'Searchable Player' }),
        fixtures.signUp(app, { name: 'Other Player' }),
        fixtures.signUp(app, { name: 'Scoped Staff' }),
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

    async function venueAndCourt(): Promise<{
      venueId: string;
      courtId: string;
    }> {
      const venue = await fixtures.createVenue(tenantId, {
        timezone: 'Asia/Manila',
      });
      const court = await fixtures.createCourt(venue.id);
      return { venueId: venue.id, courtId: court.id };
    }

    async function seed(
      venueId: string,
      courtId: string,
      options: {
        status?: 'AWAITING_PAYMENT' | 'PAYMENT_SUBMITTED' | 'CONFIRMED';
        start?: Date;
        userId?: string;
      } = {},
    ): Promise<string> {
      const start = options.start ?? localSlot('Asia/Manila', 2, 600);
      return (
        await fixtures.seedReservation({
          userId: options.userId ?? player.userId,
          venueId,
          courtId,
          status: options.status ?? 'CONFIRMED',
          holdExpiresAt:
            options.status === 'AWAITING_PAYMENT'
              ? new Date(Date.now() + 3_600_000)
              : null,
          start,
          end: new Date(+start + 3_600_000),
        })
      ).reference;
    }

    function list(venueId: string, cookie: string, query = '') {
      return request(app.getHttpServer() as Server)
        .get(`/v1/venues/${venueId}/reservations${query ? `?${query}` : ''}`)
        .set('Cookie', cookie);
    }

    it('filters by inclusive venue-local item-start date and status', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const firstStart = localSlot('Asia/Manila', 2, 600);
      const secondStart = localSlot('Asia/Manila', 3, 600);
      const firstRef = await seed(venueId, courtId, { start: firstStart });
      const secondRef = await seed(venueId, courtId, {
        start: secondStart,
        status: 'PAYMENT_SUBMITTED',
      });
      const response = await list(
        venueId,
        staff.cookie,
        `from=${localDate(secondStart)}&to=${localDate(secondStart)}&status=PAYMENT_SUBMITTED`,
      ).expect(200);
      const body = listResponse(response.body);
      expect(
        body.reservations.map((reservation) => reservation.reference),
      ).toEqual([secondRef]);
      expect(
        body.reservations.map((reservation) => reservation.reference),
      ).not.toContain(firstRef);
      expect(body.total).toBe(1);
    });

    it('searches reference, player name, and email with case-insensitive contains', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const reference = await seed(venueId, courtId, {
        userId: staff.userId,
        start: localSlot('Asia/Manila', 2, 600),
      });
      const byReference = await list(
        venueId,
        staff.cookie,
        `q=${reference.slice(2, 8).toLowerCase()}`,
      ).expect(200);
      expect(
        listResponse(byReference.body).reservations.map((row) => row.reference),
      ).toContain(reference);

      const byName = await list(venueId, staff.cookie, 'q=searchable').expect(
        200,
      );
      expect(
        listResponse(byName.body).reservations.map((row) => row.reference),
      ).toContain(reference);

      const byEmail = await list(
        venueId,
        staff.cookie,
        `q=${encodeURIComponent(staff.email.split('@')[0].toUpperCase())}`,
      ).expect(200);
      expect(
        listResponse(byEmail.body).reservations.map((row) => row.reference),
      ).toContain(reference);
    });

    it('paginates after sorting by earliest item start descending, with id as a stable tie-break', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const dayStart = localSlot('Asia/Manila', 2, 600);
      const latestStart = new Date(+dayStart + 4 * 3_600_000);
      const references = await Promise.all([
        seed(venueId, courtId, { start: dayStart }),
        seed(venueId, courtId, { start: new Date(+dayStart + 2 * 3_600_000) }),
        seed(venueId, courtId, { start: latestStart }),
        seed(venueId, courtId, { start: latestStart }),
      ]);
      const ids = await fixtures.db.reservation.findMany({
        where: { reference: { in: references } },
        select: { id: true, reference: true },
      });
      const latestReferenceOrder = ids
        .filter((row) => references.slice(2).includes(row.reference))
        .sort((left, right) => left.id.localeCompare(right.id))
        .map((row) => row.reference);
      const firstPage = await list(
        venueId,
        staff.cookie,
        `page=1&pageSize=2&from=${localDate(dayStart)}&to=${localDate(dayStart)}`,
      ).expect(200);
      const body = listResponse(firstPage.body);
      expect(body.total).toBe(4);
      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(2);
      expect(
        body.reservations.map((reservation) => reservation.reference),
      ).toEqual(latestReferenceOrder);

      const secondPage = await list(
        venueId,
        staff.cookie,
        `page=2&pageSize=2&from=${localDate(dayStart)}&to=${localDate(dayStart)}`,
      ).expect(200);
      expect(
        listResponse(secondPage.body).reservations.map((row) => row.reference),
      ).toEqual([references[1], references[0]]);
    });

    it('uses the legacy 100-row page for requests with no new query parameters', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const first = await seed(venueId, courtId, {
        status: 'PAYMENT_SUBMITTED',
      });
      const second = await seed(venueId, courtId, {
        status: 'PAYMENT_SUBMITTED',
        start: new Date(+localSlot('Asia/Manila', 2, 600) + 2 * 3_600_000),
      });
      const response = await list(
        venueId,
        staff.cookie,
        'status=PAYMENT_SUBMITTED',
      ).expect(200);
      const body = listResponse(response.body);
      expect(body.total).toBe(2);
      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(100);
      expect(body.reservations.map((row) => row.reference)).toEqual(
        expect.arrayContaining([first, second]),
      );
    });

    it('rejects invalid date ranges, page values, and oversized page sizes', async () => {
      const { venueId } = await venueAndCourt();
      await list(venueId, staff.cookie, 'from=2026-02-30').expect(400);
      await list(venueId, staff.cookie, 'from=2026-12-02&to=2026-12-01').expect(
        400,
      );
      await list(venueId, staff.cookie, 'page=0').expect(400);
      await list(venueId, staff.cookie, 'pageSize=101').expect(400);
    });

    it('denies venue-scoped staff from a different venue and adds no proof keys', async () => {
      const { venueId, courtId } = await venueAndCourt();
      await seed(venueId, courtId);
      await list(venueId, scopedStaff.cookie).expect(403);
      const response = await list(venueId, staff.cookie).expect(200);
      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toMatch(
        /proofReceiptKey|openPlayJoinToken|joinToken/i,
      );
    });

    it('filters courtId together with dates and rejects malformed court IDs', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const other = await fixtures.createCourt(venueId);
      const start = localSlot('Asia/Manila', 2, 600);
      const ref = await seed(venueId, courtId, { start });
      await seed(venueId, other.id, { start });
      const response = await list(
        venueId,
        staff.cookie,
        `courtId=${courtId}&from=${localDate(start)}&to=${localDate(start)}`,
      ).expect(200);
      expect(
        listResponse(response.body).reservations.map((r) => r.reference),
      ).toEqual([ref]);
      const foreign = await venueAndCourt();
      expect(
        (
          await list(
            venueId,
            staff.cookie,
            `courtId=${foreign.courtId}`,
          ).expect(200)
        ).body,
      ).toMatchObject({ total: 0 });
      await list(venueId, staff.cookie, 'courtId=bad').expect(400);
    });

    it('matches court and date on the same item of a multi-court reservation', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const courtB = await fixtures.createCourt(venueId);
      const monday = new Date('2030-01-07T10:00:00+08:00');
      const tuesday = new Date('2030-01-08T10:00:00+08:00');
      const referenceA = await seed(venueId, courtId, { start: monday });
      const referenceB = await seed(venueId, courtB.id, { start: tuesday });
      const reservationA = await fixtures.db.reservation.findUniqueOrThrow({
        where: { reference: referenceA },
      });
      const reservationB = await fixtures.db.reservation.findUniqueOrThrow({
        where: { reference: referenceB },
      });
      await fixtures.db.courtBooking.updateMany({
        where: { reservationId: reservationB.id },
        data: { reservationId: reservationA.id },
      });
      await fixtures.db.courtSchedule.updateMany({
        where: { reservationId: reservationB.id },
        data: { reservationId: reservationA.id },
      });
      await fixtures.db.reservation.delete({ where: { id: reservationB.id } });
      for (const suffix of ['', '/export']) {
        const url = `/v1/venues/${venueId}/reservations${suffix}`;
        const wrong = await request(app.getHttpServer() as Server)
          .get(url)
          .query({
            courtId: courtB.id,
            from: localDate(monday),
            to: localDate(monday),
          })
          .set('Cookie', staff.cookie)
          .expect(200);
        if (suffix) expect(wrong.text).not.toContain(referenceA);
        else expect(listResponse(wrong.body).total).toBe(0);
        const matching = await request(app.getHttpServer() as Server)
          .get(url)
          .query({
            courtId: courtB.id,
            from: localDate(tuesday),
            to: localDate(tuesday),
          })
          .set('Cookie', staff.cookie)
          .expect(200);
        if (suffix) expect(matching.text).toContain(referenceA);
        else
          expect(
            listResponse(matching.body).reservations.map(
              (row) => row.reference,
            ),
          ).toEqual([referenceA]);
      }
    });
    it('excludes a confirmed reservation with no schedules from completed', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const emptyRef = await seed(venueId, courtId, {
        start: localSlot('Asia/Manila', -2, 600),
      });
      await fixtures.db.courtSchedule.deleteMany({
        where: { reservation: { reference: emptyRef } },
      });
      const endedRef = await seed(venueId, courtId, {
        start: localSlot('Asia/Manila', -3, 600),
      });
      const response = await list(
        venueId,
        staff.cookie,
        'completed=true',
      ).expect(200);
      expect(
        listResponse(response.body).reservations.map((row) => row.reference),
      ).toEqual([endedRef]);
    });
    it('list and export both break equal start times by reservation id ascending', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const start = localSlot('Asia/Manila', 2, 600);
      await seed(venueId, courtId, { start });
      await seed(venueId, courtId, { start });
      const expected = await fixtures.db.reservation.findMany({
        where: { venueId },
        orderBy: { id: 'asc' },
        select: { reference: true },
      });
      const response = await list(venueId, staff.cookie).expect(200);
      expect(
        listResponse(response.body).reservations.map((row) => row.reference),
      ).toEqual(expected.map((row) => row.reference));
      const exported = await request(app.getHttpServer() as Server)
        .get(`/v1/venues/${venueId}/reservations/export`)
        .set('Cookie', staff.cookie)
        .expect(200);
      expect(
        exported.text
          .split('\r\n')
          .slice(1, -1)
          .map((line) => line.split(',')[0]),
      ).toEqual(expected.map((row) => row.reference));
    });
    it('completed requires confirmed status and every schedule ended', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const ended = await seed(venueId, courtId, {
        start: localSlot('Asia/Manila', -2, 600),
      });
      await seed(venueId, courtId);
      await seed(venueId, courtId, {
        start: localSlot('Asia/Manila', -3, 600),
        status: 'PAYMENT_SUBMITTED',
      });
      const response = await list(
        venueId,
        staff.cookie,
        'completed=true',
      ).expect(200);
      expect(
        listResponse(response.body).reservations.map((r) => r.reference),
      ).toEqual([ended]);
      await list(
        venueId,
        staff.cookie,
        'completed=true&status=AWAITING_PAYMENT',
      ).expect(400);
      await list(venueId, staff.cookie, 'completed=maybe').expect(400);
      expect(
        (await list(venueId, staff.cookie, 'completed=false').expect(200)).body,
      ).toMatchObject({ total: 3 });
    });
    it('searches guest name and phone and returns source, guest name and paid state', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const reference = await seed(venueId, courtId);
      await fixtures.db.reservation.update({
        where: { reference },
        data: {
          userId: null,
          source: 'MANUAL',
          guestName: 'Guest Example',
          guestPhone: '5551234',
        },
      });
      for (const q of ['guest example', '5551234']) {
        const response = await list(
          venueId,
          staff.cookie,
          `q=${encodeURIComponent(q)}`,
        ).expect(200);
        expect(listResponse(response.body).reservations[0]).toMatchObject({
          source: 'MANUAL',
          guestPhone: '5551234',
          isPaid: false,
          player: { name: 'Guest Example', email: '' },
        });
      }
      const start = localSlot('Asia/Manila', 2, 600);
      const response = await request(app.getHttpServer() as Server)
        .get(
          `/v1/venues/${venueId}/schedule?from=${localDate(start)}&to=${localDate(start)}`,
        )
        .set('Cookie', staff.cookie)
        .expect(200);
      expect(
        (response.body as VenueScheduleResponse).days[0]?.courts[0]?.blocks[0]
          ?.playerName,
      ).toBe('Guest Example');
    });

    it('exports current filters, safe cells and a venue-local filename; manager only', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const reference = await seed(venueId, courtId);
      await fixtures.db.reservation.update({
        where: { reference },
        data: { userId: null, source: 'MANUAL', guestName: '=Guest' },
      });
      const url = `/v1/venues/${venueId}/reservations/export`;
      await request(app.getHttpServer() as Server)
        .get(url)
        .set('Cookie', player.cookie)
        .expect(403);
      const venue = await fixtures.db.venue.findUniqueOrThrow({
        where: { id: venueId },
      });
      const response = await request(app.getHttpServer() as Server)
        .get(url)
        .query({ courtId, q: '=Guest' })
        .set('Cookie', staff.cookie)
        .expect(200);
      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toBe(
        `attachment; filename="bookings-${venue.slug}-${localDate(new Date())}.csv"`,
      );
      expect(response.text).toContain("'=Guest");
      expect(response.text).toContain(reference);
      expect(response.headers['x-truncated']).toBeUndefined();
      const empty = await request(app.getHttpServer() as Server)
        .get(url)
        .query({ q: 'no-matching-reference' })
        .set('Cookie', staff.cookie)
        .expect(200);
      expect(empty.text.split('\r\n')).toHaveLength(2);
    });
    it('export fetches at most cap plus one and marks truncation only for an extra row', async () => {
      const { venueId, courtId } = await venueAndCourt();
      const settings = app.get(ReservationExportSettings);
      const cap = jest.spyOn(settings, 'limit', 'get');
      cap.mockReturnValue(2);
      const reader = jest.spyOn(app.get(ReservationsRepository), 'listExport');
      try {
        await seed(venueId, courtId);
        await seed(venueId, courtId);
        const url = `/v1/venues/${venueId}/reservations/export`;
        const exact = await request(app.getHttpServer() as Server)
          .get(url)
          .set('Cookie', staff.cookie)
          .expect(200);
        expect(exact.headers['x-truncated']).toBeUndefined();
        await seed(venueId, courtId);
        const extra = await request(app.getHttpServer() as Server)
          .get(url)
          .set('Cookie', staff.cookie)
          .expect(200);
        expect(extra.headers['x-truncated']).toBe('true');
        expect(extra.text.split('\r\n')).toHaveLength(4);
        expect(reader).toHaveBeenLastCalledWith(venueId, expect.anything(), 3);
      } finally {
        cap.mockRestore();
        reader.mockRestore();
      }
    });
  },
);
