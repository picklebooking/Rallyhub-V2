import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { ReservationResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { Prisma } from '../generated/prisma/client';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Reservation audit transactions', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let staff: HttpTestSession;
  let booker: HttpTestSession;
  const agent = () => request(app.getHttpServer() as Server);
  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    staff = await fixtures.signUp(app, { name: 'Payment Manager' });
    booker = await fixtures.signUp(app);
  });
  afterEach(() => fixtures.expireHolds());
  afterAll(() => teardownHttpSuite(app, fixtures));
  async function ready() {
    const tenant = await fixtures.createTenant('ACTIVE');
    const venue = await fixtures.createBookingReadyVenue(tenant.id);
    const court = await fixtures.createCourt(venue.id);
    await fixtures.addMember(staff.userId, tenant.id, 'STAFF');
    const res = await agent()
      .post('/v1/reservations')
      .set('Cookie', booker.cookie)
      .set('X-Venue-Id', venue.id)
      .send({
        items: [
          {
            courtId: court.id,
            start: localSlot('Asia/Manila', 2, 600).toISOString(),
            durationHours: 1,
          },
        ],
      })
      .expect(201);
    return {
      venue: await fixtures.db.venue.findUniqueOrThrow({
        where: { id: venue.id },
      }),
      reservation: res.body as ReservationResponse,
    };
  }
  const confirm = (r: ReservationResponse) =>
    agent()
      .post(`/v1/reservations/${r.reference}/confirm`)
      .set('Cookie', staff.cookie);
  it('records one winning confirmation with locked before/after; race loser is not logged', async () => {
    const { venue, reservation: r } = await ready();
    const results = await Promise.all([confirm(r), confirm(r)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)?.body).toMatchObject({
      code: 'INVALID_TRANSITION',
    });
    const entries = await fixtures.db.activityLog.findMany({
      where: { venueId: venue.id },
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      action: 'PAYMENT_CONFIRMED',
      actorId: staff.userId,
      actorName: 'Payment Manager',
      actorRole: 'STAFF',
      entityId: r.id,
      before: { status: 'AWAITING_PAYMENT' },
      after: { status: 'CONFIRMED' },
      metadata: { venueName: venue.name, venueTimezone: 'Asia/Manila' },
    });
  });
  it('records a rejected payment with a truncated reason', async () => {
    const { reservation: r } = await ready();
    await agent()
      .post(`/v1/reservations/${r.reference}/reject`)
      .set('Cookie', staff.cookie)
      .send({ reason: 'r'.repeat(300) })
      .expect(201);
    const entries = await fixtures.db.activityLog.findMany({
      where: { entityId: r.id },
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      action: 'PAYMENT_REJECTED',
      after: { status: 'CANCELLED', rejectionReason: 'r'.repeat(199) + '…' },
    });
  });
  it.each(['plain', 'constraint', 'timeout'] as const)(
    'audit %s failure rolls back confirmation and preserves retryable BUSY handling',
    async (kind) => {
      const { reservation: r } = await ready();
      const failure =
        kind === 'plain'
          ? new Error('audit unavailable')
          : new Prisma.PrismaClientKnownRequestError('audit failed', {
              code: kind === 'constraint' ? 'P2002' : 'P2028',
              clientVersion: '7',
            });
      const record = jest
        .spyOn(app.get(ActivityLogService), 'record')
        .mockRejectedValueOnce(failure);
      try {
        const response = await confirm(r).expect(
          kind === 'timeout' ? 409 : 500,
        );
        if (kind === 'timeout')
          expect(response.body).toMatchObject({ code: 'BUSY' });
        expect(
          await fixtures.db.reservation.findUnique({ where: { id: r.id } }),
        ).toMatchObject({ status: 'AWAITING_PAYMENT', confirmedAt: null });
        expect(
          await fixtures.db.activityLog.count({ where: { entityId: r.id } }),
        ).toBe(0);
      } finally {
        record.mockRestore();
      }
    },
  );
  it('audits CSV generation and fails the request when recording fails', async () => {
    const { venue } = await ready();
    await agent()
      .get(`/v1/venues/${venue.id}/reservations/export`)
      .set('Cookie', staff.cookie)
      .expect(200);
    expect(
      await fixtures.db.activityLog.findMany({ where: { venueId: venue.id } }),
    ).toMatchObject([
      {
        action: 'RESERVATIONS_EXPORTED',
        metadata: { rowCount: 1, truncated: false },
      },
    ]);
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));
    try {
      await agent()
        .get(`/v1/venues/${venue.id}/reservations/export`)
        .set('Cookie', staff.cookie)
        .expect(500);
    } finally {
      record.mockRestore();
    }
  });
});
