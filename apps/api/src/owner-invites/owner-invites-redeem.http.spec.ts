import { Prisma } from '../generated/prisma/client';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type {
  CreateOwnerInviteResponse,
  ManagedVenuesResponse,
  RedeemOwnerInviteRequest,
  RedeemOwnerInviteResponse,
  VenuePaymentSettingsResponse,
} from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb('Owner invite redemption API (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let admin: HttpTestSession;
  let owner: HttpTestSession;
  let otherUser: HttpTestSession;

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    [admin, owner, otherUser] = await Promise.all([
      fixtures.signUp(app),
      fixtures.signUp(app),
      fixtures.signUp(app),
    ]);
    await fixtures.makePlatformAdmin(admin.userId);
  });

  afterAll(async () => {
    if (fixtures && admin) {
      await fixtures.db.ownerInvite.deleteMany({
        where: { createdById: admin.userId },
      });
    }
    await teardownHttpSuite(app, fixtures);
  });

  const agent = () => request(app.getHttpServer() as Server);
  const adminPath = '/v1/admin/owner-invites';
  const previewPath = '/v1/owner-invites/preview';
  const redeemPath = '/v1/owner-invites/redeem';
  let ipCounter = 1;
  const nextClientIp = () => `198.51.100.${ipCounter++}`;

  async function mint(email?: string): Promise<CreateOwnerInviteResponse> {
    const response = await agent()
      .post(adminPath)
      .set('Cookie', admin.cookie)
      .send(email ? { email } : {})
      .expect(201);
    return response.body as CreateOwnerInviteResponse;
  }

  const redeemBody = (token: string, slug: string) => ({
    token,
    businessName: 'Northside Racquet Group',
    venueName: 'Northside Club',
    slug,
    city: 'Cebu City',
  });

  async function redeem(
    user: HttpTestSession,
    token: string,
    slug: string,
  ): Promise<RedeemOwnerInviteResponse> {
    const response = await agent()
      .post(redeemPath)
      .set('Cookie', user.cookie)
      .set('X-Forwarded-For', nextClientIp())
      .send(redeemBody(token, slug))
      .expect(201);
    const body = response.body as RedeemOwnerInviteResponse;
    fixtures.trackTenant(body.tenantId);
    return body;
  }

  it('previews an unknown token with a top-level INVITE_INVALID code', async () => {
    const response = await agent()
      .post(previewPath)
      .set('X-Forwarded-For', nextClientIp())
      .send({ token: randomUUID() })
      .expect(404);
    expect(response.body).toMatchObject({
      statusCode: 404,
      code: 'INVITE_INVALID',
    });
  });

  it.each([
    ['expired', 'INVITE_EXPIRED'],
    ['revoked', 'INVITE_REVOKED'],
    ['used', 'INVITE_USED'],
  ] as const)(
    'previews a %s invite with the matching code',
    async (state, code) => {
      const invite = await mint();
      await fixtures.db.ownerInvite.update({
        where: { id: invite.id },
        data:
          state === 'expired'
            ? { expiresAt: new Date(Date.now() - 1000) }
            : state === 'revoked'
              ? { revokedAt: new Date() }
              : { redeemedAt: new Date(), redeemedById: owner.userId },
      });
      const response = await agent()
        .post(previewPath)
        .set('X-Forwarded-For', nextClientIp())
        .send({ token: invite.token })
        .expect(410);
      expect(response.body).toMatchObject({ statusCode: 410, code });
    },
  );

  it('previews anonymously and reports whether an email is bound', async () => {
    const unbound = await mint();
    const bound = await mint(owner.email);
    await agent()
      .post(previewPath)
      .set('X-Forwarded-For', nextClientIp())
      .send({ token: unbound.token })
      .expect(200, { emailLocked: false });
    await agent()
      .post(previewPath)
      .set('X-Forwarded-For', nextClientIp())
      .send({ token: bound.token })
      .expect(200, { emailLocked: true });
  });

  it.each(['preview', 'redeem'] as const)(
    'returns 429 after the per-client limit for %s',
    async (endpoint) => {
      const ip = nextClientIp();
      const send = () => {
        const call = agent()
          .post(endpoint === 'preview' ? previewPath : redeemPath)
          .set('X-Forwarded-For', ip);
        if (endpoint === 'redeem') {
          return call
            .set('Cookie', owner.cookie)
            .send(
              redeemBody(randomUUID(), `limit-${randomUUID().slice(0, 8)}`),
            );
        }
        return call.send({ token: randomUUID() });
      };

      const statuses: number[] = [];
      for (let attempt = 0; attempt < 11; attempt += 1) {
        statuses.push((await send()).status);
      }
      expect(statuses.slice(0, 10)).toEqual(Array(10).fill(404));
      expect(statuses[10]).toBe(429);
    },
  );

  it('requires a session to redeem', async () => {
    const invite = await mint();
    await agent()
      .post(redeemPath)
      .set('X-Forwarded-For', nextClientIp())
      .send(redeemBody(invite.token, `club-${randomUUID().slice(0, 8)}`))
      .expect(401);
  });

  it('redeems into an active tenant, a tenant-wide owner and a pending venue', async () => {
    const invite = await mint();
    const log = jest
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => {});
    const created = await redeem(
      owner,
      invite.token,
      `north-${randomUUID().slice(0, 8)}`,
    );
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining(
        `Owner invite ${invite.id} redeemed by actor ${owner.userId} for tenant ${created.tenantId}.`,
      ),
    );
    expect(log.mock.calls.flat().join(' ')).not.toContain(invite.token);
    log.mockRestore();
    expect(created.venue).toMatchObject({ name: 'Northside Club' });
    const tenant = await fixtures.db.tenant.findUniqueOrThrow({
      where: { id: created.tenantId },
    });
    const membership = await fixtures.db.tenantMember.findFirstOrThrow({
      where: { tenantId: created.tenantId, userId: owner.userId },
    });
    const venue = await fixtures.db.venue.findUniqueOrThrow({
      where: { id: created.venue.id },
    });
    expect(tenant).toMatchObject({
      name: 'Northside Racquet Group',
      status: 'ACTIVE',
      tenantOwnerName: 'Harness user',
      email: owner.email,
    });
    expect(membership).toMatchObject({
      role: 'OWNER',
      venueId: null,
      isActive: true,
    });
    expect(venue).toMatchObject({
      status: 'PENDING',
      name: 'Northside Club',
      slug: created.venue.slug,
      city: 'Cebu City',
      timezone: 'Asia/Manila',
      country: 'PH',
    });
    const managedResponse = await agent()
      .get('/v1/me/managed-venues')
      .set('Cookie', owner.cookie)
      .expect(200);
    const managed = managedResponse.body as ManagedVenuesResponse;
    expect(managed.venues).toContainEqual({
      id: venue.id,
      tenantId: tenant.id,
      name: venue.name,
      slug: venue.slug,
      status: 'PENDING',
    });
  });

  it('rejects a different account from redeeming an email-bound invite', async () => {
    const invite = await mint(owner.email);
    const response = await agent()
      .post(redeemPath)
      .set('Cookie', otherUser.cookie)
      .set('X-Forwarded-For', nextClientIp())
      .send(redeemBody(invite.token, `other-${randomUUID().slice(0, 8)}`))
      .expect(403);
    expect(response.body).toMatchObject({
      statusCode: 403,
      code: 'INVITE_EMAIL_MISMATCH',
    });
  });

  it('allows an unverified account when its email matches the invite', async () => {
    const user = await fixtures.db.user.findUniqueOrThrow({
      where: { id: owner.userId },
      select: { emailVerified: true },
    });
    expect(user.emailVerified).toBe(false);
    const invite = await mint(owner.email);
    const response = await redeem(
      owner,
      invite.token,
      `verified-${randomUUID().slice(0, 8)}`,
    );
    expect(response.tenantId).toBeTruthy();
  });

  it('returns INVITE_USED on a second redeem', async () => {
    const invite = await mint();
    const slug = `used-${randomUUID().slice(0, 8)}`;
    await redeem(owner, invite.token, slug);
    const response = await agent()
      .post(redeemPath)
      .set('Cookie', otherUser.cookie)
      .send(redeemBody(invite.token, `${slug}-other`))
      .expect(410);
    expect(response.body).toMatchObject({ code: 'INVITE_USED' });
  });

  it('allows exactly one of two concurrent redeems', async () => {
    const invite = await mint();
    const results = await Promise.all([
      agent()
        .post(redeemPath)
        .set('Cookie', owner.cookie)
        .set('X-Forwarded-For', nextClientIp())
        .send(redeemBody(invite.token, `race-a-${randomUUID().slice(0, 8)}`)),
      agent()
        .post(redeemPath)
        .set('Cookie', otherUser.cookie)
        .set('X-Forwarded-For', nextClientIp())
        .send(redeemBody(invite.token, `race-b-${randomUUID().slice(0, 8)}`)),
    ]);
    expect(results.filter((result) => result.status === 201)).toHaveLength(1);
    expect(results.filter((result) => result.status === 410)).toHaveLength(1);
    const winner = results.find((result) => result.status === 201);
    const winnerBody = winner?.body as
      | { tenantId: string; venue: { id: string } }
      | undefined;
    expect(typeof winnerBody?.venue.id).toBe('string');
    const tenantId = winnerBody?.tenantId;
    if (tenantId) fixtures.trackTenant(tenantId);
  });

  it('leaves a taken-slug invite unused and accepts a later free slug', async () => {
    const invite = await mint();
    const existingTenant = await fixtures.createTenant('ACTIVE');
    const takenSlug = `taken-${randomUUID().slice(0, 8)}`;
    await fixtures.db.venue.create({
      data: { tenantId: existingTenant.id, name: 'Existing', slug: takenSlug },
    });
    const conflict = await agent()
      .post(redeemPath)
      .set('Cookie', owner.cookie)
      .set('X-Forwarded-For', nextClientIp())
      .send(redeemBody(invite.token, takenSlug))
      .expect(409);
    expect(conflict.body).toMatchObject({ code: 'SLUG_TAKEN' });
    expect(
      (
        await fixtures.db.ownerInvite.findUniqueOrThrow({
          where: { id: invite.id },
        })
      ).redeemedAt,
    ).toBeNull();
    await redeem(owner, invite.token, `free-${randomUUID().slice(0, 8)}`);
  });

  it('leaves an invalid-slug invite unused and then redeems it with a valid slug', async () => {
    const invite = await mint();
    const invalid = await agent()
      .post(redeemPath)
      .set('Cookie', owner.cookie)
      .set('X-Forwarded-For', nextClientIp())
      .send(redeemBody(invite.token, 'admin'))
      .expect(400);
    expect(invalid.body).toMatchObject({ statusCode: 400 });
    expect(
      (
        await fixtures.db.ownerInvite.findUniqueOrThrow({
          where: { id: invite.id },
        })
      ).redeemedAt,
    ).toBeNull();
    await redeem(owner, invite.token, `valid-${randomUUID().slice(0, 8)}`);
  });

  it('lets an existing owner redeem a second invite into a separate tenant', async () => {
    const first = await mint();
    const second = await mint();
    const firstBusiness = await redeem(
      owner,
      first.token,
      `first-${randomUUID().slice(0, 8)}`,
    );
    const secondBusiness = await redeem(
      owner,
      second.token,
      `second-${randomUUID().slice(0, 8)}`,
    );
    expect(secondBusiness.tenantId).not.toBe(firstBusiness.tenantId);
  });

  const onboardingFields = {
    courtCount: 3,
    hours: { opensAt: '06:00', closesAt: '00:00' },
    rates: {
      hourlyRate: '350.50',
      eveningRate: '450.00',
      eveningStartsAtMinute: 1080,
    },
    paymentMode: 'MANUAL_QR',
  } satisfies Partial<RedeemOwnerInviteRequest>;

  async function redeemWith(
    token: string,
    // Loosely typed on purpose: the rejection cases send values outside the
    // contract (for example an unknown paymentMode).
    body: Record<string, unknown>,
  ): Promise<request.Response> {
    return agent()
      .post(redeemPath)
      .set('Cookie', owner.cookie)
      .set('X-Forwarded-For', nextClientIp())
      .send({
        ...redeemBody(token, `onboard-${randomUUID().slice(0, 8)}`),
        ...body,
      });
  }

  it('creates courts, opening hours for every weekday, rates and payment mode on redeem', async () => {
    const invite = await mint();
    const response = await redeemWith(invite.token, onboardingFields);
    expect(response.status).toBe(201);
    const created = response.body as RedeemOwnerInviteResponse;
    fixtures.trackTenant(created.tenantId);

    const venue = await fixtures.db.venue.findUniqueOrThrow({
      where: { id: created.venue.id },
    });
    expect(venue.status).toBe('PENDING');
    expect(venue.paymentMode).toBe('MANUAL_QR');
    expect(venue.hourlyRate?.toFixed(2)).toBe('350.50');
    expect(venue.eveningRate?.toFixed(2)).toBe('450.00');
    expect(venue.eveningStartsAtMinute).toBe(1080);

    const courts = await fixtures.db.court.findMany({
      where: { venueId: venue.id },
      orderBy: { name: 'asc' },
      select: { name: true, status: true },
    });
    expect(courts).toEqual([
      { name: 'Court 1', status: 'ACTIVE' },
      { name: 'Court 2', status: 'ACTIVE' },
      { name: 'Court 3', status: 'ACTIVE' },
    ]);

    const settings = await fixtures.db.venueBookingSettings.findUniqueOrThrow({
      where: { venueId: venue.id },
      include: { openingHours: true },
    });
    expect(settings).toMatchObject({
      minDurationHours: 1,
      maxDurationHours: 8,
      horizonDays: 60,
      startAlignment: 'HOUR',
    });
    expect(settings.openingHours).toHaveLength(7);
    expect(new Set(settings.openingHours.map((row) => row.weekday)).size).toBe(
      7,
    );
    for (const row of settings.openingHours)
      expect(row).toMatchObject({ opensAtMinute: 360, closesAtMinute: 0 });

    const paymentResponse = await agent()
      .get(`/venues/${venue.id}/payment-settings`)
      .set('Cookie', owner.cookie)
      .expect(200);
    expect(paymentResponse.body as VenuePaymentSettingsResponse).toMatchObject({
      venueId: venue.id,
      hourlyRate: '350.50',
      eveningRate: '450.00',
      eveningStartsAtMinute: 1080,
      paymentMode: 'MANUAL_QR',
      hasQr: false,
    });
  });

  it('keeps the previous redeem behavior when onboarding fields are omitted', async () => {
    const invite = await mint();
    const created = await redeem(
      owner,
      invite.token,
      `plain-${randomUUID().slice(0, 8)}`,
    );
    const venue = await fixtures.db.venue.findUniqueOrThrow({
      where: { id: created.venue.id },
    });
    expect(venue).toMatchObject({
      status: 'PENDING',
      paymentMode: 'MANUAL_QR',
      hourlyRate: null,
      eveningRate: null,
      eveningStartsAtMinute: 1020,
    });
    expect(
      await fixtures.db.court.count({ where: { venueId: venue.id } }),
    ).toBe(0);
    expect(
      await fixtures.db.venueBookingSettings.count({
        where: { venueId: venue.id },
      }),
    ).toBe(0);
  });

  it('persists new onboarding fields, selected weekdays and server-set terms acceptance', async () => {
    const invite = await mint();
    const submittedAt = Date.now();
    const response = await redeemWith(invite.token, {
      address: '  12 Court Lane ',
      email: '  owner@northside.example ',
      description: '  Courts for everyone. ',
      courtSetting: 'OUTDOOR',
      amenities: [' Showers ', 'SHOWERS', 'Parking'],
      latitude: 10.3157,
      longitude: 123.8854,
      facebookUrl: 'facebook.com/northside',
      instagramUrl: 'https://instagram.com/northside',
      termsAccepted: true,
      termsAcceptedAt: '2000-01-01T00:00:00.000Z',
      operatingDays: ['MONDAY', 'WEDNESDAY', 'MONDAY'],
      hours: { opensAt: '06:00', closesAt: '22:00' },
    });
    expect(response.status).toBe(201);
    const created = response.body as RedeemOwnerInviteResponse;
    fixtures.trackTenant(created.tenantId);
    const venue = await fixtures.db.venue.findUniqueOrThrow({
      where: { id: created.venue.id },
    });
    expect(venue).toMatchObject({
      address: '12 Court Lane',
      email: 'owner@northside.example',
      description: 'Courts for everyone.',
      courtSetting: 'OUTDOOR',
      amenities: ['Showers', 'Parking'],
      facebookUrl: 'https://facebook.com/northside',
      instagramUrl: 'https://instagram.com/northside',
      termsVersion: 'venue-owner-v1',
    });
    expect(venue.latitude?.toFixed(6)).toBe('10.315700');
    expect(venue.longitude?.toFixed(6)).toBe('123.885400');
    expect(venue.termsAcceptedAt?.getTime()).toBeGreaterThanOrEqual(
      submittedAt,
    );
    expect(venue.termsAcceptedAt?.toISOString()).not.toBe(
      '2000-01-01T00:00:00.000Z',
    );
    const settings = await fixtures.db.venueBookingSettings.findUniqueOrThrow({
      where: { venueId: venue.id },
      include: { openingHours: true },
    });
    expect(settings.openingHours.map((row) => row.weekday).sort()).toEqual([
      'MONDAY',
      'WEDNESDAY',
    ]);
  });

  it.each([
    ['courtCount out of range', { courtCount: 13 }, 'Court count'],
    [
      'hours closing before opening',
      { hours: { opensAt: '20:00', closesAt: '08:00' } },
      'Closing time must be after opening time',
    ],
    [
      'hours off the half hour',
      { hours: { opensAt: '08:15', closesAt: '20:00' } },
      'Opening time',
    ],
    [
      'hours shorter than the minimum booking',
      { hours: { opensAt: '10:00', closesAt: '10:30' } },
      'at least 1 hour',
    ],
    ['a zero hourly rate', { rates: { hourlyRate: '0' } }, 'Hourly rate'],
    [
      'a float-precision evening rate',
      { rates: { hourlyRate: '500', eveningRate: '1.001' } },
      'Evening rate',
    ],
    [
      'an evening start past the end of day',
      { rates: { hourlyRate: '500', eveningStartsAtMinute: 1440 } },
      'Evening start',
    ],
    ['an unknown payment mode', { paymentMode: 'CASH' }, 'Payment mode'],
    [
      'PayMongo while it is not live',
      { paymentMode: 'PAYMONGO' },
      'PayMongo is not available yet.',
    ],
    ['invalid court setting', { courtSetting: 'ROOFTOP' }, 'Court setting'],
    ['empty amenity', { amenities: ['   '] }, 'cannot be empty'],
    [
      'amenity longer than 40 characters',
      { amenities: ['x'.repeat(41)] },
      '40 characters',
    ],
    [
      'more than 20 amenities',
      { amenities: Array.from({ length: 21 }, (_, i) => `Amenity ${i}`) },
      '20 amenities',
    ],
    ['latitude out of range', { latitude: 91, longitude: 0 }, 'Latitude'],
    ['only one coordinate', { latitude: 0 }, 'provided together'],
    ['longitude out of range', { latitude: 0, longitude: 181 }, 'Longitude'],
    [
      'invalid social protocol',
      { facebookUrl: 'javascript:alert(1)' },
      'HTTP or HTTPS',
    ],
    [
      'social URL too long',
      { instagramUrl: 'i'.repeat(201) },
      '200 characters',
    ],
    ['address too long', { address: 'a'.repeat(201) }, '200 characters'],
    ['invalid email', { email: 'not-an-email' }, 'valid email'],
    [
      'description too long',
      { description: 'd'.repeat(501) },
      '500 characters',
    ],
    ['non-boolean terms agreement', { termsAccepted: 'yes' }, 'true or false'],
    ['empty operating days', { operatingDays: [] }, 'at least one'],
    ['unknown operating day', { operatingDays: ['FUNDAY'] }, 'valid weekdays'],
  ])(
    'rejects %s with INVALID_INPUT and leaves the invite unused',
    async (_case, body, message) => {
      const invite = await mint();
      const response = await redeemWith(invite.token, body);
      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'INVALID_INPUT',
      });
      expect((response.body as { message: string }).message).toContain(message);
      expect(
        (
          await fixtures.db.ownerInvite.findUniqueOrThrow({
            where: { id: invite.id },
          })
        ).redeemedAt,
      ).toBeNull();
    },
  );

  it('rolls back the whole onboarding when the slug is taken', async () => {
    const invite = await mint();
    const existingTenant = await fixtures.createTenant('ACTIVE');
    const takenSlug = `taken-${randomUUID().slice(0, 8)}`;
    await fixtures.db.venue.create({
      data: { tenantId: existingTenant.id, name: 'Existing', slug: takenSlug },
    });
    const businessName = `Rollback ${randomUUID().slice(0, 8)}`;
    const conflict = await redeemWith(invite.token, {
      ...onboardingFields,
      businessName,
      slug: takenSlug,
    });
    expect(conflict.status).toBe(409);
    expect(conflict.body).toMatchObject({ code: 'SLUG_TAKEN' });
    expect(
      (
        await fixtures.db.ownerInvite.findUniqueOrThrow({
          where: { id: invite.id },
        })
      ).redeemedAt,
    ).toBeNull();
    expect(
      await fixtures.db.tenant.count({ where: { name: businessName } }),
    ).toBe(0);
    const takenVenue = await fixtures.db.venue.findUniqueOrThrow({
      where: { slug: takenSlug },
      select: { id: true, tenantId: true },
    });
    expect(takenVenue.tenantId).toBe(existingTenant.id);
    expect(
      await fixtures.db.court.count({ where: { venueId: takenVenue.id } }),
    ).toBe(0);
    expect(
      await fixtures.db.venueBookingSettings.count({
        where: { venueId: takenVenue.id },
      }),
    ).toBe(0);
  });
  it('rolls back every onboarding write on audit failure, then emits one redemption snapshot', async () => {
    const invite = await mint();
    const slug = `audit-${randomUUID().slice(0, 8)}`;
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));
    const ownerMembersBefore = await fixtures.db.tenantMember.count({
      where: { userId: owner.userId },
    });
    try {
      await agent()
        .post(redeemPath)
        .set('Cookie', owner.cookie)
        .set('X-Forwarded-For', nextClientIp())
        .send({ ...redeemBody(invite.token, slug), courtCount: 2 })
        .expect(500);
      // Scoped to this test's own data: other suites create tenants in parallel.
      expect(await fixtures.db.venue.count({ where: { slug } })).toBe(0);
      expect(
        await fixtures.db.tenantMember.count({
          where: { userId: owner.userId },
        }),
      ).toBe(ownerMembersBefore);
      expect(
        await fixtures.db.ownerInvite.findUniqueOrThrow({
          where: { id: invite.id },
        }),
      ).toMatchObject({ redeemedAt: null, tenantId: null });
    } finally {
      record.mockRestore();
    }
    const result = await redeem(owner, invite.token, slug);
    const entries = await fixtures.db.activityLog.findMany({
      where: { tenantId: result.tenantId },
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      action: 'OWNER_INVITE_REDEEMED',
      actorId: owner.userId,
      actorRole: 'OWNER',
      venueId: result.venue.id,
      after: { tenantId: result.tenantId, venueId: result.venue.id },
    });
  });
  it('returns BUSY and leaves an invite unused when the audit transaction times out', async () => {
    const invite = await mint();
    const slug = `audit-busy-${randomUUID().slice(0, 8)}`;
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('audit timeout', {
          code: 'P2028',
          clientVersion: '7',
        }),
      );
    try {
      const response = await agent()
        .post(redeemPath)
        .set('Cookie', owner.cookie)
        .set('X-Forwarded-For', nextClientIp())
        .send(redeemBody(invite.token, slug))
        .expect(409);
      expect(response.body).toMatchObject({ code: 'BUSY' });
      expect(
        await fixtures.db.ownerInvite.findUniqueOrThrow({
          where: { id: invite.id },
        }),
      ).toMatchObject({ redeemedAt: null, tenantId: null });
      expect(
        await fixtures.db.venue.findUnique({ where: { slug } }),
      ).toBeNull();
      expect(
        await fixtures.db.activityLog.count({
          where: { entityId: invite.id, action: 'OWNER_INVITE_REDEEMED' },
        }),
      ).toBe(0);
    } finally {
      record.mockRestore();
    }
  });
});
