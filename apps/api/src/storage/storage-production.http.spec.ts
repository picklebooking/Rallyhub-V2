import type { INestApplication } from '@nestjs/common';
import type { ReservationResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { localSlot } from '../test-support/booking-times';
import { StorageService } from './storage.service';
import { UnconfiguredStorageService } from './unconfigured-storage.service';
import { receiptKey } from './storage.rules';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Production storage endpoints without R2', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let cookie: string;
  let reservation: ReservationResponse;
  const originalEnv = process.env.NODE_ENV;
  const originalR2 = process.env.R2_ENABLED;
  beforeAll(async () => {
    process.env.NODE_ENV = 'production';
    process.env.R2_ENABLED = 'false';
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    const user = await fixtures.signUp(app);
    cookie = user.cookie;
    const tenant = await fixtures.createTenant('ACTIVE');
    const venue = await fixtures.createBookingReadyVenue(tenant.id);
    await fixtures.addMember(user.userId, tenant.id, 'OWNER');
    const court = await fixtures.createCourt(venue.id);
    const response = await request(app.getHttpServer() as Server)
      .post('/v1/reservations')
      .set('Cookie', cookie)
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
    reservation = response.body as ReservationResponse;
    await fixtures.db.reservation.update({
      where: { id: reservation.id },
      data: { proofReceiptKey: receiptKey(venue.id, reservation.id, 'png') },
    });
  });
  afterAll(async () => {
    await teardownHttpSuite(app, fixtures);
    if (originalEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalEnv;
    if (originalR2 === undefined) delete process.env.R2_ENABLED;
    else process.env.R2_ENABLED = originalR2;
  });
  it('uses no in-memory fake and upload-url and receipt-url return 503', async () => {
    expect(app.get(StorageService)).toBeInstanceOf(UnconfiguredStorageService);
    for (const method of ['upload', 'receipt']) {
      const agent = request(app.getHttpServer() as Server);
      const response =
        method === 'upload'
          ? await agent
              .post(
                `/v1/reservations/${reservation.reference}/proof/upload-url`,
              )
              .set('Cookie', cookie)
              .send({ contentType: 'image/png', sizeBytes: 4 })
          : await agent
              .get(
                `/v1/reservations/${reservation.reference}/proof/receipt-url`,
              )
              .set('Cookie', cookie);
      expect(response.status).toBe(503);
      expect(response.body).toMatchObject({
        message: 'Uploads are not configured',
      });
    }
  });
  it('QR upload returns 503 until production R2 is configured', async () => {
    const response = await request(app.getHttpServer() as Server)
      .post(`/venues/${reservation.venue.id}/payment-qr/upload-url`)
      .set('Cookie', cookie)
      .send({ contentType: 'image/png', sizeBytes: 4 })
      .expect(503);
    expect(response.body).toMatchObject({
      message: 'Uploads are not configured',
    });
  });
  it('does not register the dev upload route in the production application', async () => {
    await request(app.getHttpServer() as Server)
      .put('/v1/dev/uploads/qr%2Ftest?token=x')
      .set('Content-Type', 'image/png')
      .send(Buffer.alloc(1))
      .expect(404);
  });
});
