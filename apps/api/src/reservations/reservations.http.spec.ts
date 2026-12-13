import { jest } from '@jest/globals';
import { randomUUID } from 'node:crypto';
import { PNRHelper } from '../helper/pnr.helper';
import type { INestApplication } from '@nestjs/common';
import type {
  CreateReservationRequest,
  ReservationResponse,
} from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';
import { priceBooking } from '../court-book/pricing';

function describeIfDb(name: string, fn: () => void) {
  return (process.env.TEST_DATABASE_URL ? describe : describe.skip)(name, fn);
}

describeIfDb('Reservation creation API (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let owner: HttpTestSession;
  const originalVerificationRequired = process.env.EMAIL_VERIFICATION_REQUIRED;
  const start = localSlot('Asia/Manila', 2, 960).toISOString();
  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    owner = await fixtures.signUp(app);
  });
  afterEach(() => fixtures.expireHolds());
  afterAll(async () => {
    if (originalVerificationRequired === undefined)
      delete process.env.EMAIL_VERIFICATION_REQUIRED;
    else process.env.EMAIL_VERIFICATION_REQUIRED = originalVerificationRequired;
    await teardownHttpSuite(app, fixtures);
  });
  async function ready() {
    const tenant = await fixtures.createTenant('ACTIVE');
    const venue = await fixtures.createBookingReadyVenue(tenant.id);
    const courts = await Promise.all([
      fixtures.createCourt(venue.id),
      fixtures.createCourt(venue.id),
    ]);
    return { venueId: venue.id, courts };
  }
  const post = (venueId: string, body: CreateReservationRequest) =>
    request(app.getHttpServer() as Server)
      .post('/v1/reservations')
      .set('Cookie', owner.cookie)
      .set('X-Venue-Id', venueId)
      .send(body);
  const item = (courtId: string) => ({ courtId, start, durationHours: 2 });
  it('gates unverified accounts only when email verification is required', async () => {
    const venue = await ready();
    process.env.EMAIL_VERIFICATION_REQUIRED = 'true';
    const blocked = await post(venue.venueId, {
      items: [item(venue.courts[0].id)],
    }).expect(403);
    expect(blocked.body).toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    expect(
      await fixtures.db.reservation.count({
        where: { venueId: venue.venueId },
      }),
    ).toBe(0);

    process.env.EMAIL_VERIFICATION_REQUIRED = 'false';
    await post(venue.venueId, { items: [item(venue.courts[0].id)] }).expect(
      201,
    );
  });
  it('lists and charges a premium court at its own rate, set only by its venue', async () => {
    const venue = await ready();
    const [standard, premium] = venue.courts;
    const { tenantId, slug } = await fixtures.db.venue.findUniqueOrThrow({
      where: { id: venue.venueId },
    });
    const manager = await fixtures.signUp(app);
    await fixtures.addMember(manager.userId, tenantId, 'OWNER');
    const stranger = await fixtures.signUp(app);
    const other = await fixtures.createTenant('ACTIVE');
    await fixtures.addMember(stranger.userId, other.id, 'OWNER');
    const patch = (session: HttpTestSession) =>
      request(app.getHttpServer() as Server)
        .patch(`/courts/${premium.id}`)
        .set('Cookie', session.cookie)
        .send({ isPremium: true, placement: 'INDOOR', hourlyRate: '1500.00' });

    await patch(stranger).expect(403);
    expect((await patch(manager).expect(200)).body).toMatchObject({
      isPremium: true,
      placement: 'INDOOR',
      hourlyRate: '1500.00',
      eveningRate: null,
    });

    const listed = await request(app.getHttpServer() as Server)
      .get(`/v1/public/venues/${slug}`)
      .expect(200);
    const courts = (listed.body as { courts: Record<string, unknown>[] })
      .courts;
    expect(courts.find((court) => court.id === premium.id)).toEqual({
      id: premium.id,
      name: expect.any(String) as string,
      status: 'ACTIVE',
      placement: 'INDOOR',
      isPremium: true,
    });

    const created = await post(venue.venueId, {
      items: [item(standard.id), item(premium.id)],
    }).expect(201);
    // 4 PM for two hours: ₱800 standard, ₱1,500 premium, no evening rate yet.
    expect((created.body as ReservationResponse).total).toBe('4600.00');
  });
  it('returns the venue timezone on create and on reads after the venue is suspended', async () => {
    const venue = await ready();
    const timezone = 'America/Los_Angeles';
    await fixtures.db.venue.update({
      where: { id: venue.venueId },
      data: { timezone },
    });
    const created = await post(venue.venueId, {
      items: [
        {
          courtId: venue.courts[0].id,
          start: localSlot(timezone, 2, 600).toISOString(),
          durationHours: 1,
        },
      ],
    }).expect(201);
    expect((created.body as ReservationResponse).venue).toMatchObject({
      timezone,
    });
    await fixtures.db.venue.update({
      where: { id: venue.venueId },
      data: { status: 'SUSPENDED' },
    });
    const found = await request(app.getHttpServer() as Server)
      .get(
        `/v1/reservations/${(created.body as ReservationResponse).reference}`,
      )
      .set('Cookie', owner.cookie)
      .expect(200);
    expect((found.body as ReservationResponse).venue).toMatchObject({
      timezone,
    });
  });
  it('creates reservation, bookings and schedules atomically with server totals and matching references', async () => {
    const venue = await ready();
    await fixtures.db.venue.update({
      where: { id: venue.venueId },
      data: { hourlyRate: '800.10', eveningRate: '1000.20' },
    });
    const response = await post(venue.venueId, {
      items: venue.courts.map((c) => item(c.id)),
    });
    expect(response.status).toBe(201);
    const body = response.body as ReservationResponse;
    const price = priceBooking({
      startMinuteOfDay: 960,
      durationHours: 2,
      hourlyRate: '800.10',
      eveningRate: '1000.20',
      eveningStartsAtMinute: 1020,
    });
    expect(body).toMatchObject({
      status: 'AWAITING_PAYMENT',
      total: '3600.60',
      proof: { referenceNumber: null, hasReceipt: false },
    });
    expect(body.items.map((i) => i.price)).toEqual([price, price]);
    expect(body.items).toHaveLength(2);
    expect(+new Date(body.holdExpiresAt!) - Date.now()).toBeGreaterThan(
      29 * 60_000,
    );
    const rows = await fixtures.db.courtBooking.findMany({
      where: { reservationId: body.id },
    });
    const schedules = await fixtures.db.courtSchedule.findMany({
      where: { reservationId: body.id },
    });
    expect(rows).toHaveLength(2);
    expect(schedules).toHaveLength(2);
    expect(rows.map((r) => r.referenceId).sort()).toEqual(
      schedules.map((r) => r.referenceId).sort(),
    );
    expect(rows.map((r) => r.referenceId).sort()).toEqual([
      `${body.reference}-1`,
      `${body.reference}-2`,
    ]);
    for (const row of [...rows, ...schedules])
      expect(row).toMatchObject({
        userId: owner.userId,
        userEmail: owner.email,
      });
  });
  it('all-or-nothing when one item conflicts; 409 includes courtId and start', async () => {
    const v = await ready();
    await post(v.venueId, { items: [item(v.courts[1].id)] }).expect(201);
    const before = await fixtures.db.court.findMany({
      where: { venueId: v.venueId },
      orderBy: { id: 'asc' },
    });
    const response = await post(v.venueId, {
      items: v.courts.map((c) => item(c.id)),
    });
    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({
      code: 'SLOT_TAKEN',
      courtId: v.courts[1].id,
      start,
    });
    expect(
      await fixtures.db.reservation.count({ where: { venueId: v.venueId } }),
    ).toBe(1);
    expect(
      await fixtures.db.courtBooking.count({ where: { venueId: v.venueId } }),
    ).toBe(1);
    expect(
      await fixtures.db.courtSchedule.count({ where: { venueId: v.venueId } }),
    ).toBe(1);
    expect(
      await fixtures.db.court.findMany({
        where: { venueId: v.venueId },
        orderBy: { id: 'asc' },
      }),
    ).toEqual(before);
  });
  it.each(['hourlyRate', 'paymentQrKey'] as const)(
    'VENUE_NOT_READY without %s',
    async (field) => {
      const v = await ready();
      await fixtures.db.venue.update({
        where: { id: v.venueId },
        data: { [field]: null },
      });
      const response = await post(v.venueId, { items: [item(v.courts[0].id)] });
      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code: 'VENUE_NOT_READY' });
      expect(
        await fixtures.db.reservation.count({ where: { venueId: v.venueId } }),
      ).toBe(0);
    },
  );
  it('rejects courts from another venue without inserts', async () => {
    const a = await ready();
    const b = await ready();
    expect(
      (
        await post(a.venueId, {
          items: [item(a.courts[0].id), item(b.courts[0].id)],
        })
      ).status,
    ).toBe(409);
    expect(
      await fixtures.db.reservation.count({ where: { venueId: a.venueId } }),
    ).toBe(0);
  });
  it('open play with 2 items is 400', async () => {
    const v = await ready();
    await post(v.venueId, {
      items: v.courts.map((c) => item(c.id)),
      openPlay: {},
    }).expect(400);
  });
  it('rejects overlapping items in one cart before inserts', async () => {
    const v = await ready();
    const response = await post(v.venueId, {
      items: [
        item(v.courts[0].id),
        {
          ...item(v.courts[0].id),
          start: new Date(+new Date(start) + 3_600_000).toISOString(),
        },
      ],
    });
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'OVERLAPPING_ITEMS' });
    expect(
      await fixtures.db.reservation.count({ where: { venueId: v.venueId } }),
    ).toBe(0);
  });
  it('an expired AWAITING_PAYMENT hold does not block a new reservation', async () => {
    const v = await ready();
    const first = (await post(v.venueId, { items: [item(v.courts[0].id)] }))
      .body as ReservationResponse;
    await fixtures.db.reservation.update({
      where: { id: first.id },
      data: { holdExpiresAt: new Date(Date.now() - 1) },
    });
    await post(v.venueId, { items: [item(v.courts[0].id)] }).expect(201);
  });
  it('old create-booking endpoint returns AWAITING_PAYMENT reservation (no free path)', async () => {
    const v = await ready();
    const response = await request(app.getHttpServer() as Server)
      .post('/v1/booking/create-booking')
      .set('Cookie', owner.cookie)
      .set('X-Venue-Id', v.venueId)
      .send({
        courtId: v.courts[0].id,
        date: start,
        rentDuration: 2,
        isOpenPlay: true,
      });
    expect(response.status).toBe(201);
    const body = response.body as {
      bookingReferenceID: string;
      bookingId: string;
      openPlayJoinToken: string;
    };
    const row = await fixtures.db.reservation.findUniqueOrThrow({
      where: { reference: body.bookingReferenceID },
      include: { bookings: true, schedules: true },
    });
    expect(row.status).toBe('AWAITING_PAYMENT');
    expect(row.total.toFixed(2)).toBe('1600.00');
    expect(row.bookings[0]).toMatchObject({
      id: body.bookingId,
      openPlayJoinToken: body.openPlayJoinToken,
    });
    expect(row.bookings[0].referenceId).toBe(row.schedules[0].referenceId);
  });
  it.each([0, 21])('validates cart size %s', async (count) => {
    const items = Array.from({ length: count }, () =>
      item('00000000-0000-4000-8000-000000000000'),
    );
    const v = await ready();
    await post(v.venueId, { items }).expect(400);
  });
  it('rejects malformed instants and invalid durations without a write', async () => {
    const v = await ready();
    for (const invalid of [
      { start: '2026-12-01' },
      { durationHours: 0 },
      { durationHours: -1 },
      { durationHours: 1.5 },
      { durationHours: 25 },
    ]) {
      await post(v.venueId, {
        items: [{ ...item(v.courts[0].id), ...invalid }],
      }).expect(400);
    }
  });
  it('reference collision with an existing reservation retries', async () => {
    const v = await ready();
    const existing = (await post(v.venueId, { items: [item(v.courts[0].id)] }))
      .body as ReservationResponse;
    const helper = app.get(PNRHelper);
    const generate = jest
      .spyOn(
        helper as unknown as { generateReferenceId(): string },
        'generateReferenceId',
      )
      .mockReturnValueOnce(existing.reference)
      .mockReturnValueOnce(`RH-${randomUUID()}`);
    try {
      const response = await post(v.venueId, { items: [item(v.courts[1].id)] });
      expect(response.status).toBe(201);
      expect((response.body as ReservationResponse).reference).not.toBe(
        existing.reference,
      );
      expect(generate).toHaveBeenCalledTimes(2);
    } finally {
      generate.mockRestore();
    }
  });
  it('requires authentication', async () => {
    const v = await ready();
    await request(app.getHttpServer() as Server)
      .post('/v1/reservations')
      .set('X-Venue-Id', v.venueId)
      .send({ items: [item(v.courts[0].id)] })
      .expect(401);
  });
});
