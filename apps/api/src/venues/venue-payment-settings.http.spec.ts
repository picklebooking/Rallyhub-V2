import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type {
  UploadUrlResponse,
  VenuePaymentSettingsResponse,
} from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { StorageService } from '../storage/storage.service';
import { qrKey } from '../storage/storage.rules';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Venue payment settings HTTP (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let owner: HttpTestSession;
  let player: HttpTestSession;
  let foreignStaff: HttpTestSession;
  let venueId: string;
  let foreignVenueId: string;
  const agent = () => request(app.getHttpServer() as Server);
  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    owner = await fixtures.signUp(app);
    player = await fixtures.signUp(app);
    foreignStaff = await fixtures.signUp(app);
    const tenant = await fixtures.createTenant('ACTIVE');
    venueId = (await fixtures.createVenue(tenant.id, { status: 'ACTIVE' })).id;
    await fixtures.addMember(owner.userId, tenant.id, 'OWNER');
    const foreignTenant = await fixtures.createTenant('ACTIVE');
    foreignVenueId = (await fixtures.createVenue(foreignTenant.id)).id;
    await fixtures.addMember(foreignStaff.userId, foreignTenant.id, 'STAFF');
  });
  afterAll(() => teardownHttpSuite(app, fixtures));
  it.each(['player', 'foreignStaff'] as const)(
    'non-manager %s cannot read or set payment settings or upload a QR',
    async (role) => {
      const user = role === 'player' ? player : foreignStaff;
      await agent()
        .get(`/venues/${venueId}/payment-settings`)
        .set('Cookie', user.cookie)
        .expect(403);
      await agent()
        .put(`/venues/${venueId}/payment-settings`)
        .set('Cookie', user.cookie)
        .send({ hourlyRate: '800.00' })
        .expect(403);
      await agent()
        .post(`/venues/${venueId}/payment-qr/upload-url`)
        .set('Cookie', user.cookie)
        .send({ contentType: 'image/png', sizeBytes: 4 })
        .expect(403);
    },
  );
  it('uses the path venue and stores canonical decimal rates', async () => {
    const response = await agent()
      .put(`/venues/${venueId}/payment-settings`)
      .set('Cookie', owner.cookie)
      .set('X-Venue-Id', foreignVenueId)
      .send({
        hourlyRate: '800.10',
        eveningRate: '1000.20',
        eveningStartsAtMinute: 1020,
      })
      .expect(200);
    expect(response.body).toMatchObject({
      venueId,
      hourlyRate: '800.10',
      eveningRate: '1000.20',
      eveningStartsAtMinute: 1020,
      paymentMode: 'MANUAL_QR',
      hasQr: false,
      qrUrl: null,
    });
    expect(
      (
        await fixtures.db.venue.findUniqueOrThrow({ where: { id: venueId } })
      ).hourlyRate!.toFixed(2),
    ).toBe('800.10');
  });
  it('logs changed allowlisted payment fields without QR keys and rolls back on failure', async () => {
    const entries = await fixtures.db.activityLog.findMany({
      where: { venueId, action: 'PAYMENT_SETTINGS_UPDATED' },
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      actorId: owner.userId,
      actorRole: 'OWNER',
      after: { hourlyRate: '800.10', eveningRate: '1000.20' },
    });
    expect(JSON.stringify(entries[0].after)).not.toContain('paymentQrKey');
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));
    try {
      await agent()
        .put(`/venues/${venueId}/payment-settings`)
        .set('Cookie', owner.cookie)
        .send({ hourlyRate: '999.00' })
        .expect(500);
      expect(
        (
          await fixtures.db.venue.findUniqueOrThrow({ where: { id: venueId } })
        ).hourlyRate!.toFixed(2),
      ).toBe('800.10');
    } finally {
      record.mockRestore();
    }
  });
  it.each(['0', '0.00', '-1', 'free', '1.001', '100000000.00', 8, null])(
    'rate validation rejects %j',
    async (rate) => {
      await agent()
        .put(`/venues/${venueId}/payment-settings`)
        .set('Cookie', owner.cookie)
        .send({ hourlyRate: rate })
        .expect(400);
    },
  );
  it.each([-1, 1440, null, 1.5])('evening start rejects %j', async (minute) => {
    await agent()
      .put(`/venues/${venueId}/payment-settings`)
      .set('Cookie', owner.cookie)
      .send({ hourlyRate: '800.00', eveningStartsAtMinute: minute })
      .expect(400);
  });
  it('evening rate may be cleared and evening minute accepts both bounds', async () => {
    for (const minute of [0, 1439]) {
      const response = await agent()
        .put(`/venues/${venueId}/payment-settings`)
        .set('Cookie', owner.cookie)
        .send({
          hourlyRate: '800',
          eveningRate: null,
          eveningStartsAtMinute: minute,
        })
        .expect(200);
      expect(response.body).toMatchObject({
        hourlyRate: '800.00',
        eveningRate: null,
        eveningStartsAtMinute: minute,
      });
    }
  });
  it('QR keys from another venue and missing objects are rejected', async () => {
    for (const key of [qrKey(foreignVenueId, 'png'), qrKey(venueId, 'png')])
      await agent()
        .put(`/venues/${venueId}/payment-qr`)
        .set('Cookie', owner.cookie)
        .send({ key })
        .expect(400);
  });
  it('QR objects over 5MB or with invalid types are rejected', async () => {
    const head = jest.spyOn(app.get(StorageService), 'headObject');
    try {
      for (const metadata of [
        { sizeBytes: 5 * 1024 * 1024 + 1, contentType: 'image/png' },
        { sizeBytes: 4, contentType: 'application/pdf' },
      ]) {
        head.mockResolvedValue(metadata);
        await agent()
          .put(`/venues/${venueId}/payment-qr`)
          .set('Cookie', owner.cookie)
          .send({ key: qrKey(venueId, 'png') })
          .expect(400);
      }
    } finally {
      head.mockRestore();
    }
  });
  async function upload(): Promise<string> {
    const response = await agent()
      .post(`/venues/${venueId}/payment-qr/upload-url`)
      .set('Cookie', owner.cookie)
      .send({ contentType: 'image/png', sizeBytes: 4 })
      .expect(201);
    const url = response.body as UploadUrlResponse;
    await agent()
      .put(url.uploadUrl.replace('/api/backend', ''))
      .set('Content-Type', 'image/png')
      .send(Buffer.alloc(4))
      .expect(204);
    return url.key;
  }
  it('replacing a QR deletes the old object after commit only when the key changes', async () => {
    const first = await upload();
    await agent()
      .put(`/venues/${venueId}/payment-qr`)
      .set('Cookie', owner.cookie)
      .send({ key: first })
      .expect(200);
    await agent()
      .put(`/venues/${venueId}/payment-qr`)
      .set('Cookie', owner.cookie)
      .send({ key: first })
      .expect(200);
    const entries = await fixtures.db.activityLog.findMany({
      where: { venueId, action: 'PAYMENT_QR_UPDATED' },
    });
    expect(entries).toHaveLength(1);
    expect(JSON.stringify(entries[0].after)).not.toContain(first);
    expect(entries[0]).toMatchObject({ after: { qrChanged: true } });
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));
    const failedKey = await upload();
    try {
      await agent()
        .put(`/venues/${venueId}/payment-qr`)
        .set('Cookie', owner.cookie)
        .send({ key: failedKey })
        .expect(500);
      expect(
        (await fixtures.db.venue.findUniqueOrThrow({ where: { id: venueId } }))
          .paymentQrKey,
      ).toBe(first);
    } finally {
      record.mockRestore();
    }
    expect(await app.get(StorageService).headObject(first)).not.toBeNull();
    const second = await upload();
    await agent()
      .put(`/venues/${venueId}/payment-qr`)
      .set('Cookie', owner.cookie)
      .send({ key: second })
      .expect(200);
    expect(await app.get(StorageService).headObject(first)).toBeNull();
    const response = await agent()
      .get(`/venues/${venueId}/payment-settings`)
      .set('Cookie', owner.cookie)
      .expect(200);
    expect((response.body as VenuePaymentSettingsResponse).hasQr).toBe(true);
    expect((response.body as VenuePaymentSettingsResponse).qrUrl).toContain(
      'token=',
    );
  });
});
