import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { ReservationResponse, UploadUrlResponse } from '@workspace/shared';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { StorageService } from '../storage/storage.service';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb(
  'Reservation manual payments HTTP (requires TEST_DATABASE_URL)',
  () => {
    let app: INestApplication;
    let fixtures: HttpFixtures;
    let booker: HttpTestSession;
    let staff: HttpTestSession;
    let stranger: HttpTestSession;
    let foreignStaff: HttpTestSession;
    let foreignVenue: string;
    const oldSecret = process.env.CRON_SECRET;
    const start = localSlot('Asia/Manila', 2, 600).toISOString();
    beforeAll(async () => {
      process.env.CRON_SECRET = 'test-cron-secret';
      app = await createHttpTestApp();
      fixtures = new HttpFixtures();
      [booker, staff, stranger, foreignStaff] = await Promise.all(
        Array.from({ length: 4 }, () => fixtures.signUp(app)),
      );
      const tenant = await fixtures.createTenant('ACTIVE');
      foreignVenue = (await fixtures.createBookingReadyVenue(tenant.id)).id;
      await fixtures.addMember(foreignStaff.userId, tenant.id, 'STAFF');
    });
    afterEach(async () => {
      await fixtures.expireHolds();
      // Keep each test isolated now that proofless PAYMENT_SUBMITTED rows
      // intentionally consume a user's active hold allowance.
      await fixtures.db.reservation.updateMany({
        where: { userId: booker.userId, status: 'PAYMENT_SUBMITTED' },
        data: { proofReferenceNumber: 'test-cleanup-proof' },
      });
    });
    afterAll(async () => {
      if (oldSecret === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = oldSecret;
      await teardownHttpSuite(app, fixtures);
    });
    const agent = () => request(app.getHttpServer() as Server);
    const path = (r: ReservationResponse, suffix = '') =>
      `/v1/reservations/${r.reference}${suffix}`;
    async function reserve(
      venueId: string,
      courtId: string,
    ): Promise<ReservationResponse> {
      const response = await agent()
        .post('/v1/reservations')
        .set('Cookie', booker.cookie)
        .set('X-Venue-Id', venueId)
        .send({ items: [{ courtId, start, durationHours: 1 }] })
        .expect(201);
      return response.body as ReservationResponse;
    }
    async function ready() {
      const tenant = await fixtures.createTenant('ACTIVE');
      const venue = await fixtures.createBookingReadyVenue(tenant.id);
      const court = await fixtures.createCourt(venue.id);
      await fixtures.addMember(staff.userId, tenant.id, 'STAFF');
      return {
        venueId: venue.id,
        courtId: court.id,
        reservation: await reserve(venue.id, court.id),
      };
    }
    const paid = (r: ReservationResponse) =>
      agent().post(path(r, '/mark-paid')).set('Cookie', booker.cookie);
    const confirm = (r: ReservationResponse, user = staff) =>
      agent().post(path(r, '/confirm')).set('Cookie', user.cookie);
    const reject = (r: ReservationResponse, user = staff) =>
      agent()
        .post(path(r, '/reject'))
        .set('Cookie', user.cookie)
        .send({ reason: 'Transfer not received' });

    async function moveStartIntoPast(id: string): Promise<void> {
      const start = new Date(Date.now() - 2 * 3_600_000);
      await fixtures.db.courtSchedule.updateMany({
        where: { reservationId: id },
        data: {
          bookedDate: start,
          dateTimeVacant: new Date(+start + 3_600_000),
        },
      });
      await fixtures.db.courtBooking.updateMany({
        where: { reservationId: id },
        data: { bookDate: start },
      });
    }
    it('confirm of PAYMENT_SUBMITTED succeeds after the slot start has passed', async () => {
      const { reservation: r } = await ready();
      await paid(r).expect(201);
      await moveStartIntoPast(r.id);
      const response = await confirm(r).expect(201);
      expect(response.body).toMatchObject({ status: 'CONFIRMED' });
    });
    it('confirm of AWAITING_PAYMENT after the slot start is a RULE_VIOLATION', async () => {
      const { reservation: r } = await ready();
      await moveStartIntoPast(r.id);
      const response = await confirm(r).expect(400);
      expect(response.body).toMatchObject({ code: 'RULE_VIOLATION' });
      expect(
        (
          await fixtures.db.reservation.findUniqueOrThrow({
            where: { id: r.id },
          })
        ).status,
      ).toBe('AWAITING_PAYMENT');
    });
    it('confirm of PAYMENT_SUBMITTED preserves payment despite edited opening hours', async () => {
      const { reservation: r, venueId } = await ready();
      await paid(r).expect(201);
      await fixtures.setBookingSettings(venueId, {
        minDurationHours: 1,
        maxDurationHours: 8,
        horizonDays: 60,
        startAlignment: 'HOUR',
        hours: [],
      });
      await confirm(r).expect(201);
    });
    it('mark-paid clears the hold', async () => {
      const { reservation: r } = await ready();
      const response = await paid(r).expect(201);
      expect(response.body).toMatchObject({
        status: 'PAYMENT_SUBMITTED',
        holdExpiresAt: null,
      });
      const saved = await fixtures.db.reservation.findUniqueOrThrow({
        where: { id: r.id },
      });
      expect(saved.submittedAt).not.toBeNull();
    });
    it('late mark-paid succeeds after expiry when slots still free', async () => {
      const { reservation: r } = await ready();
      await fixtures.db.reservation.update({
        where: { id: r.id },
        data: { status: 'EXPIRED', holdExpiresAt: new Date(Date.now() - 1) },
      });
      await fixtures.db.courtSchedule.updateMany({
        where: { reservationId: r.id },
        data: { isVacant: true, isActive: false },
      });
      await paid(r).expect(201);
      expect(
        await fixtures.db.courtSchedule.findFirst({
          where: { reservationId: r.id },
        }),
      ).toMatchObject({ isVacant: false, isActive: true });
    });
    it('late mark-paid is 409 SLOT_TAKEN_AFTER_EXPIRY when re-booked and changes nothing', async () => {
      const { reservation: r, venueId, courtId } = await ready();
      await fixtures.db.reservation.update({
        where: { id: r.id },
        data: { holdExpiresAt: new Date(Date.now() - 1) },
      });
      await reserve(venueId, courtId);
      const before = await fixtures.db.reservation.findUnique({
        where: { id: r.id },
      });
      const response = await paid(r).expect(409);
      expect(response.body).toMatchObject({ code: 'SLOT_TAKEN_AFTER_EXPIRY' });
      expect((response.body as { venue: { name: string } }).venue.name).toBe(
        r.venue.name,
      );
      expect(
        await fixtures.db.reservation.findUnique({ where: { id: r.id } }),
      ).toEqual(before);
    });
    it.each(['mark-paid', 'confirm'] as const)(
      '%s re-checks overlap even when the hold looks live; legacy NULL rows are included',
      async (action) => {
        const { reservation: r, venueId, courtId } = await ready();
        await fixtures.db.courtSchedule.create({
          data: {
            venueId,
            courtId,
            userId: stranger.userId,
            userEmail: stranger.email,
            bookedDate: new Date(start),
            dateTimeVacant: new Date(+new Date(start) + 3_600_000),
            hoursBooked: 1,
            referenceId: randomUUID(),
            isVacant: false,
            isActive: true,
          },
        });
        const response = await (
          action === 'confirm' ? confirm(r) : paid(r)
        ).expect(409);
        expect(response.body).toMatchObject({
          code: 'SLOT_TAKEN_AFTER_EXPIRY',
        });
        expect(
          (
            await fixtures.db.reservation.findUniqueOrThrow({
              where: { id: r.id },
            })
          ).status,
        ).toBe('AWAITING_PAYMENT');
      },
    );
    it('AND composition preserves both blocking OR and own-row exclusion OR', async () => {
      const { reservation: r, venueId, courtId } = await ready();
      await fixtures.db.reservation.update({
        where: { id: r.id },
        data: { status: 'CANCELLED' },
      });
      const current = await reserve(venueId, courtId);
      // Old cancelled non-vacant rows must be ignored; current own rows must also be ignored.
      await confirm(current).expect(201);
    });
    it('proof requires at least one field and another reservation receipt key is rejected', async () => {
      const { reservation: r } = await ready();
      for (const body of [
        {},
        { referenceNumber: ' ' },
        { receiptKey: `receipts/${r.venue.id}/another/${randomUUID()}.png` },
      ])
        await agent()
          .put(path(r, '/proof'))
          .set('Cookie', booker.cookie)
          .send(body)
          .expect(400);
    });
    it('receiptKey whose object is missing or over 5MB is rejected', async () => {
      const { reservation: r } = await ready();
      const key = `receipts/${r.venue.id}/${r.id}/${randomUUID()}.png`;
      await agent()
        .put(path(r, '/proof'))
        .set('Cookie', booker.cookie)
        .send({ receiptKey: key })
        .expect(400);
      const head = jest
        .spyOn(app.get(StorageService), 'headObject')
        .mockResolvedValue({
          sizeBytes: 5 * 1024 * 1024 + 1,
          contentType: 'image/png',
        });
      try {
        await agent()
          .put(path(r, '/proof'))
          .set('Cookie', booker.cookie)
          .send({ receiptKey: key })
          .expect(400);
        head.mockResolvedValue({
          sizeBytes: 4,
          contentType: 'application/pdf',
        });
        await agent()
          .put(path(r, '/proof'))
          .set('Cookie', booker.cookie)
          .send({ receiptKey: key })
          .expect(400);
      } finally {
        head.mockRestore();
      }
    });
    it('upload-url rejects non-image types and sizes over 5MB', async () => {
      const { reservation: r } = await ready();
      for (const body of [
        { contentType: 'application/pdf', sizeBytes: 10 },
        { contentType: 'image/png', sizeBytes: 5 * 1024 * 1024 + 1 },
        { contentType: 'image/png', sizeBytes: 0 },
      ])
        await agent()
          .post(path(r, '/proof/upload-url'))
          .set('Cookie', booker.cookie)
          .send(body)
          .expect(400);
    });
    async function attachReceipt(r: ReservationResponse): Promise<string> {
      const response = await agent()
        .post(path(r, '/proof/upload-url'))
        .set('Cookie', booker.cookie)
        .send({ contentType: 'image/png', sizeBytes: 4 })
        .expect(201);
      const upload = response.body as UploadUrlResponse;
      await agent()
        .put(upload.uploadUrl.replace('/api/backend', ''))
        .set('Content-Type', 'image/png')
        .send(Buffer.from([1, 2, 3, 4]))
        .expect(204);
      await agent()
        .put(path(r, '/proof'))
        .set('Cookie', booker.cookie)
        .send({ receiptKey: upload.key })
        .expect(200);
      return upload.key;
    }
    it('staff of the venue and the booker get receipt urls; different user and foreign staff get 404, ignoring X-Venue-Id', async () => {
      const { reservation: r } = await ready();
      await attachReceipt(r);
      for (const user of [booker, staff])
        await agent()
          .get(path(r, '/proof/receipt-url'))
          .set('Cookie', user.cookie)
          .set('X-Venue-Id', foreignVenue)
          .expect(200);
      const entries = await fixtures.db.activityLog.findMany({
        where: { entityId: r.id },
      });
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({
        action: 'RECEIPT_VIEWED',
        actorId: staff.userId,
      });
      const record = jest
        .spyOn(app.get(ActivityLogService), 'record')
        .mockRejectedValueOnce(new Error('audit unavailable'));
      try {
        await agent()
          .get(path(r, '/proof/receipt-url'))
          .set('Cookie', staff.cookie)
          .expect(500);
      } finally {
        record.mockRestore();
      }
      for (const user of [stranger, foreignStaff]) {
        await agent()
          .get(path(r, '/proof/receipt-url'))
          .set('Cookie', user.cookie)
          .set('X-Venue-Id', r.venue.id)
          .expect(404);
        await agent()
          .get(path(r))
          .set('Cookie', user.cookie)
          .set('X-Venue-Id', r.venue.id)
          .expect(404);
      }
    });
    it('replacing proof deletes old objects only after commit and only if the key differs', async () => {
      const { reservation: r } = await ready();
      const firstKey = await attachReceipt(r);
      const storage = app.get(StorageService);
      await agent()
        .put(path(r, '/proof'))
        .set('Cookie', booker.cookie)
        .send({ receiptKey: firstKey })
        .expect(200);
      expect(await storage.headObject(firstKey)).not.toBeNull();
      await attachReceipt(r);
      expect(await storage.headObject(firstKey)).toBeNull();
    });
    it('confirm/reject only for venue managers; duplicate confirmation, mark-paid and proof stay invalid', async () => {
      const { reservation: r } = await ready();
      await confirm(r, booker).expect(403);
      await reject(r, booker).expect(403);
      await confirm(r, stranger).expect(404);
      await reject(r, foreignStaff).expect(404);
      await confirm(r).expect(201);
      await reject(r, booker).expect(403);
      await paid(r).expect(409);
      await agent()
        .put(path(r, '/proof'))
        .set('Cookie', booker.cookie)
        .send({ referenceNumber: '123456' })
        .expect(409);
    });
    it('staff can reject a CONFIRMED reservation and the slot frees; booker cannot reject it', async () => {
      const { reservation: r, venueId, courtId } = await ready();
      await confirm(r).expect(201);
      await reject(r, booker).expect(403);
      const response = await reject(r).expect(201);
      expect(response.body).toMatchObject({
        status: 'CANCELLED',
        rejectionReason: 'Transfer not received',
      });
      const saved = await fixtures.db.reservation.findUniqueOrThrow({
        where: { id: r.id },
      });
      expect(saved.rejectedAt).not.toBeNull();
      expect(saved.resolvedById).toBe(staff.userId);
      expect(
        await fixtures.db.courtBooking.findFirst({
          where: { reservationId: r.id },
        }),
      ).toMatchObject({ isActive: false });
      expect(
        await fixtures.db.courtSchedule.findFirst({
          where: { reservationId: r.id },
        }),
      ).toMatchObject({ isActive: false, isVacant: true });
      await reserve(venueId, courtId);
    });
    it('reject frees slot and deactivates bookings; a new reservation succeeds', async () => {
      const { reservation: r, venueId, courtId } = await ready();
      await paid(r).expect(201);
      await reject(r).expect(201);
      expect(
        await fixtures.db.courtBooking.findFirst({
          where: { reservationId: r.id },
        }),
      ).toMatchObject({ isActive: false });
      expect(
        await fixtures.db.courtSchedule.findFirst({
          where: { reservationId: r.id },
        }),
      ).toMatchObject({ isActive: false, isVacant: true });
      const saved = await agent()
        .get(path(r))
        .set('Cookie', booker.cookie)
        .expect(200);
      expect(saved.body).toMatchObject({
        status: 'CANCELLED',
        rejectionReason: 'Transfer not received',
      });
      await reserve(venueId, courtId);
    });
    it('GET reservation does not expire it; overdue AWAITING_PAYMENT is swept only with CRON_SECRET and PAYMENT_SUBMITTED is never swept', async () => {
      const a = (await ready()).reservation;
      const b = (await ready()).reservation;
      const c = (await ready()).reservation;
      await fixtures.db.reservation.update({
        where: { id: a.id },
        data: { holdExpiresAt: new Date(Date.now() - 1000) },
      });
      await paid(b).expect(201);
      await agent()
        .get(path(a))
        .set('Cookie', booker.cookie)
        .set('X-Venue-Id', foreignVenue)
        .expect(200);
      expect(
        (
          await fixtures.db.reservation.findUniqueOrThrow({
            where: { id: a.id },
          })
        ).status,
      ).toBe('AWAITING_PAYMENT');
      await agent().get('/v1/internal/reservations/expire').expect(401);
      await agent()
        .get('/v1/internal/reservations/expire')
        .set('Authorization', 'Bearer wrong')
        .expect(401);
      await agent()
        .get('/v1/internal/reservations/expire')
        .set('Authorization', 'Bearer test-cron-secret')
        .expect(200);
      expect(
        (
          await fixtures.db.reservation.findUniqueOrThrow({
            where: { id: a.id },
          })
        ).status,
      ).toBe('EXPIRED');
      expect(
        (
          await fixtures.db.reservation.findUniqueOrThrow({
            where: { id: b.id },
          })
        ).status,
      ).toBe('PAYMENT_SUBMITTED');
      expect(
        (
          await fixtures.db.reservation.findUniqueOrThrow({
            where: { id: c.id },
          })
        ).status,
      ).toBe('AWAITING_PAYMENT');
    });
    it('accepts trimmed reference-only proof and the staff list no longer marks needsProof', async () => {
      const { reservation: r } = await ready();
      await paid(r).expect(201);
      const proof = await agent()
        .put(path(r, '/proof'))
        .set('Cookie', booker.cookie)
        .send({ referenceNumber: '  BANK-1234  ' })
        .expect(200);
      expect(proof.body).toMatchObject({
        proof: { referenceNumber: 'BANK-1234', hasReceipt: false },
      });
      const list = await agent()
        .get(`/v1/venues/${r.venue.id}/reservations`)
        .set('Cookie', staff.cookie)
        .expect(200);
      expect(list.body).toMatchObject({
        reservations: [{ needsProof: false }],
      });
    });
    it('staff can confirm an expired reservation only after reclaiming its free slots', async () => {
      const { reservation: r } = await ready();
      await fixtures.db.reservation.update({
        where: { id: r.id },
        data: { status: 'EXPIRED' },
      });
      await confirm(r).expect(201);
      expect(
        (
          await fixtures.db.reservation.findUniqueOrThrow({
            where: { id: r.id },
          })
        ).status,
      ).toBe('CONFIRMED');
    });
    it('staff list is scoped to the path venue and marks needsProof', async () => {
      const { reservation: r } = await ready();
      await paid(r).expect(201);
      const response = await agent()
        .get(`/v1/venues/${r.venue.id}/reservations?status=PAYMENT_SUBMITTED`)
        .set('Cookie', staff.cookie)
        .set('X-Venue-Id', foreignVenue)
        .expect(200);
      expect(response.body).toMatchObject({
        reservations: [
          {
            reference: r.reference,
            needsProof: true,
            player: { id: booker.userId, email: booker.email },
          },
        ],
      });
      await agent()
        .get(`/v1/venues/${r.venue.id}/reservations`)
        .set('Cookie', foreignStaff.cookie)
        .expect(403);
    });
    it('venue-scoped staff cannot access another venue in the same tenant', async () => {
      const tenant = await fixtures.createTenant('ACTIVE');
      const venueA = await fixtures.createBookingReadyVenue(tenant.id);
      const venueB = await fixtures.createBookingReadyVenue(tenant.id);
      await fixtures.addMember(stranger.userId, tenant.id, 'STAFF', venueA.id);

      await agent()
        .get(`/venues/${venueB.id}/payment-settings`)
        .set('Cookie', stranger.cookie)
        .expect(403);
      await agent()
        .get(`/v1/venues/${venueB.id}/reservations`)
        .set('Cookie', stranger.cookie)
        .expect(403);
    });
  },
);
