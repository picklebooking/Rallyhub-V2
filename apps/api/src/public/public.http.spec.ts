import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import type {
  ListPublicVenuesResponse,
  PublicVenueResponse,
  VenueAvailabilityResponse,
} from '@workspace/shared';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';
import { localSlot } from '../test-support/booking-times';
import { localParts } from '../court-book/booking-rules';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Public venue HTTP reads (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let tenantId: string;
  let venueId: string;
  let courtId: string;
  let slug: string;
  let userId: string;
  const start = localSlot('Asia/Manila', 1, 600);
  const p = localParts(start, 'Asia/Manila');
  const date = `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    tenantId = (await fixtures.createTenant('ACTIVE')).id;
    venueId = (await fixtures.createBookingReadyVenue(tenantId)).id;
    courtId = (await fixtures.createCourt(venueId)).id;
    slug = (
      await fixtures.db.venue.findUniqueOrThrow({ where: { id: venueId } })
    ).slug;
    const user = await fixtures.signUp(app, {
      email: `secret-${randomUUID()}@example.com`,
    });
    userId = user.userId;
  });
  afterAll(() => teardownHttpSuite(app, fixtures));
  const get = (path: string) =>
    request(app.getHttpServer() as Server).get(path);
  const availability = () =>
    get(`/v1/public/venues/${slug}/availability?date=${date}`);

  it('lists only ACTIVE venues of ACTIVE tenants, anonymously', async () => {
    const pending = await fixtures.createVenue(tenantId);
    const suspendedTenant = await fixtures.createTenant('SUSPENDED');
    const suspended = await fixtures.createVenue(suspendedTenant.id, {
      status: 'ACTIVE',
    });
    const response = await get('/v1/public/venues');
    expect(response.status).toBe(200);
    const ids = (response.body as ListPublicVenuesResponse).venues.map(
      (v) => v.id,
    );
    expect(ids).toContain(venueId);
    expect(ids).not.toContain(pending.id);
    expect(ids).not.toContain(suspended.id);
  });
  it('omits legacy venues with invalid timezones without breaking the list', async () => {
    const invalid = await fixtures.createBookingReadyVenue(tenantId);
    const invalidVenue = await fixtures.db.venue.update({
      where: { id: invalid.id },
      data: { timezone: 'Not/AZone' },
    });
    try {
      const response = await get('/v1/public/venues').expect(200);
      const ids = (response.body as ListPublicVenuesResponse).venues.map(
        (venue) => venue.id,
      );
      expect(ids).toContain(venueId);
      expect(ids).not.toContain(invalid.id);
      await get(`/v1/public/venues/${invalidVenue.slug}`).expect(404);
    } finally {
      await fixtures.db.venue.update({
        where: { id: invalid.id },
        data: { timezone: 'Asia/Manila' },
      });
    }
  });
  it('includes today open-slot count and first starts in the venue list response', async () => {
    const listed = (await get('/v1/public/venues').expect(200))
      .body as ListPublicVenuesResponse;
    const item = listed.venues.find((venue) => venue.id === venueId)!;
    const today = localParts(new Date(), 'Asia/Manila');
    const todayIso = `${today.year}-${String(today.month).padStart(2, '0')}-${String(today.day).padStart(2, '0')}`;
    const availabilityResponse = await get(
      `/v1/public/venues/${slug}/availability?date=${todayIso}`,
    ).expect(200);
    const available = (
      availabilityResponse.body as VenueAvailabilityResponse
    ).courts
      .flatMap((court) => court.slots)
      .filter((slot) => slot.state === 'available');
    expect(item.todayAvailability).toEqual({
      openSlotCount: available.length,
      openStartCount: new Set(available.map((slot) => slot.start)).size,
      starts: [...new Set(available.map((slot) => slot.start))]
        .sort()
        .slice(0, 3),
    });
  });
  it('does not expose email/userId/tenantId of any user or storage keys', async () => {
    const response = await get(`/v1/public/venues/${slug}`);
    expect(response.status).toBe(200);
    const venue = response.body as PublicVenueResponse;
    expect(venue).toMatchObject({
      id: venueId,
      courts: [{ id: courtId, status: 'ACTIVE' }],
      hourlyRate: '800.00',
      bookingReady: true,
    });
    expect(typeof venue.courts[0].name).toBe('string');
    for (const key of [
      'tenantId',
      'userId',
      'paymentQrKey',
      'bookingSettings',
      'userEmail',
    ])
      expect(venue).not.toHaveProperty(key);
    expect(JSON.stringify(venue)).not.toContain(userId);
  });
  it('returns the public venue profile without owner terms metadata', async () => {
    await fixtures.db.venue.update({
      where: { id: venueId },
      data: {
        address: '12 Court Lane',
        description: 'Courts for everyone.',
        courtSetting: 'OUTDOOR',
        amenities: ['Showers', 'Parking'],
        latitude: '10.315700',
        longitude: '123.885400',
        facebookUrl: 'https://facebook.com/northside',
        instagramUrl: 'https://instagram.com/northside',
        termsAcceptedAt: new Date(),
        termsVersion: 'venue-owner-v1',
      },
    });
    const response = (await get(`/v1/public/venues/${slug}`).expect(200))
      .body as PublicVenueResponse;
    expect(response).toMatchObject({
      address: '12 Court Lane',
      description: 'Courts for everyone.',
      courtSetting: 'OUTDOOR',
      amenities: ['Showers', 'Parking'],
      latitude: 10.3157,
      longitude: 123.8854,
      facebookUrl: 'https://facebook.com/northside',
      instagramUrl: 'https://instagram.com/northside',
    });
    expect(response).not.toHaveProperty('termsAcceptedAt');
    expect(response).not.toHaveProperty('termsVersion');
  });
  it('404 for inactive venue slug and unknown slug', async () => {
    const venue = await fixtures.createVenue(tenantId, { status: 'INACTIVE' });
    const row = await fixtures.db.venue.findUniqueOrThrow({
      where: { id: venue.id },
    });
    expect((await get(`/v1/public/venues/${row.slug}`)).status).toBe(404);
    expect(
      (await get(`/v1/public/venues/missing-${randomUUID()}`)).status,
    ).toBe(404);
  });
  it('bookingReady is false without a QR', async () => {
    await fixtures.db.venue.update({
      where: { id: venueId },
      data: { paymentQrKey: null },
    });
    expect((await availability()).body).toMatchObject({ bookingReady: false });
    await fixtures.db.venue.update({
      where: { id: venueId },
      data: { paymentQrKey: `qr/${venueId}/${randomUUID()}.png` },
    });
  });
  async function occupy(
    status: 'AWAITING_PAYMENT' | 'PAYMENT_SUBMITTED' | 'CONFIRMED',
    holdExpiresAt: Date | null,
    openplay = false,
  ): Promise<string> {
    const reservation = await fixtures.db.reservation.create({
      data: {
        reference: randomUUID(),
        venueId,
        userId,
        status,
        total: '800.00',
        holdExpiresAt,
      },
    });
    const referenceId = `${reservation.reference}-1`;
    await fixtures.db.courtSchedule.create({
      data: {
        venueId,
        courtId,
        userId,
        userEmail: 'private@example.com',
        bookedDate: start,
        dateTimeVacant: new Date(+start + 3_600_000),
        hoursBooked: 1,
        isVacant: false,
        isActive: true,
        referenceId,
        reservationId: reservation.id,
      },
    });
    await fixtures.db.courtBooking.create({
      data: {
        venueId,
        courtId,
        userId,
        userEmail: 'private@example.com',
        bookDate: start,
        isActive: true,
        referenceId,
        reservationId: reservation.id,
        isOpenPlay: openplay,
        isOpenPlayPublic: openplay,
        openPlayCapacity: openplay ? 4 : null,
        openPlayJoinToken: openplay ? randomUUID() : null,
      },
    });
    return reservation.id;
  }
  function slot(response: request.Response) {
    return (response.body as VenueAvailabilityResponse).courts
      .find((c) => c.courtId === courtId)!
      .slots.find((s) => +new Date(s.start) === +start)!;
  }
  it('availability marks an expired AWAITING_PAYMENT hold as available', async () => {
    await occupy('AWAITING_PAYMENT', new Date(Date.now() - 1000));
    const response = await availability();
    expect(response.status).toBe(200);
    expect(slot(response).state).toBe('available');
  });
  it('availability marks PAYMENT_SUBMITTED as held and CONFIRMED as booked', async () => {
    const id = await occupy('PAYMENT_SUBMITTED', null);
    expect(slot(await availability()).state).toBe('held');
    await fixtures.db.reservation.update({
      where: { id },
      data: { status: 'CONFIRMED' },
    });
    expect(slot(await availability()).state).toBe('booked');
    await fixtures.db.reservation.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  });
  it('availability marks a public confirmed open play booking as openplay', async () => {
    const id = await occupy('CONFIRMED', null, true);
    expect(slot(await availability()).state).toBe('openplay');
    await fixtures.db.reservation.update({
      where: { id },
      data: { status: 'PAYMENT_SUBMITTED' },
    });
    expect(slot(await availability()).state).toBe('held');
  });
  it('availability rejects date outside horizon and malformed dates', async () => {
    for (const value of ['2099-01-01', '2026-02-30', 'x', '2026-1-1']) {
      expect(
        (await get(`/v1/public/venues/${slug}/availability?date=${value}`))
          .status,
      ).toBe(400);
    }
  });
});
