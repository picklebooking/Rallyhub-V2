import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { ManagedVenuesResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { StorageService } from '../storage/storage.service';
import { qrKey } from '../storage/storage.rules';
import { VenueActivationRepository } from './venue-activation.repository';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb(
  'Venue automatic activation HTTP (requires TEST_DATABASE_URL)',
  () => {
    let app: INestApplication;
    let fixtures: HttpFixtures;
    let owner: HttpTestSession;

    beforeAll(async () => {
      app = await createHttpTestApp();
      fixtures = new HttpFixtures();
      owner = await fixtures.signUp(app);
    });

    afterAll(() => teardownHttpSuite(app, fixtures));

    const agent = () => request(app.getHttpServer() as Server);

    async function pendingVenue(
      opts: {
        tenantStatus?: 'ACTIVE' | 'PENDING' | 'SUSPENDED' | 'INACTIVE';
        venueStatus?: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
      } = {},
    ): Promise<{ tenantId: string; venueId: string }> {
      const tenant = await fixtures.createTenant(opts.tenantStatus ?? 'ACTIVE');
      const venue = await fixtures.createVenue(tenant.id, {
        status: opts.venueStatus ?? 'PENDING',
      });
      await fixtures.addMember(owner.userId, tenant.id, 'OWNER');
      return { tenantId: tenant.id, venueId: venue.id };
    }

    async function createCourt(venueId: string, name = 'Court 1') {
      const response = await agent()
        .post('/courts')
        .set('Cookie', owner.cookie)
        .set('X-Venue-Id', venueId)
        .send({ name })
        .expect(201);
      return response.body as { id: string; venueId: string };
    }

    async function updateCourt(courtId: string, name = 'Updated Court') {
      return agent()
        .patch(`/courts/${courtId}`)
        .set('Cookie', owner.cookie)
        .send({ name })
        .expect(200);
    }

    async function setRates(venueId: string) {
      await agent()
        .put(`/venues/${venueId}/payment-settings`)
        .set('Cookie', owner.cookie)
        .send({ hourlyRate: '800.00' })
        .expect(200);
    }

    async function setQr(venueId: string) {
      const key = qrKey(venueId, 'png');
      const head = jest
        .spyOn(app.get(StorageService), 'headObject')
        .mockResolvedValue({ sizeBytes: 64, contentType: 'image/png' });
      try {
        await agent()
          .put(`/venues/${venueId}/payment-qr`)
          .set('Cookie', owner.cookie)
          .send({ key })
          .expect(200);
      } finally {
        head.mockRestore();
      }
    }

    async function status(venueId: string): Promise<string> {
      const venue = await fixtures.db.venue.findUniqueOrThrow({
        where: { id: venueId },
        select: { status: true },
      });
      return venue.status;
    }

    it('activates when the rate is saved last and returns the status from managed venues', async () => {
      const { venueId } = await pendingVenue();
      await createCourt(venueId);
      await fixtures.db.venue.update({
        where: { id: venueId },
        data: { paymentQrKey: qrKey(venueId, 'png') },
      });
      await setRates(venueId);
      expect(await status(venueId)).toBe('ACTIVE');
      const managedResponse = await agent()
        .get('/v1/me/managed-venues')
        .set('Cookie', owner.cookie)
        .expect(200);
      const managed = managedResponse.body as ManagedVenuesResponse;
      expect(managed.venues.find((venue) => venue.id === venueId)?.status).toBe(
        'ACTIVE',
      );
    });

    it('activates when the QR is saved last', async () => {
      const { venueId } = await pendingVenue();
      await createCourt(venueId);
      await fixtures.db.venue.update({
        where: { id: venueId },
        data: { hourlyRate: '800.00' },
      });
      await setQr(venueId);
      expect(await status(venueId)).toBe('ACTIVE');
    });

    it('activates when the last active court is created or enabled', async () => {
      const { venueId } = await pendingVenue();
      await fixtures.db.venue.update({
        where: { id: venueId },
        data: {
          hourlyRate: '800.00',
          paymentQrKey: qrKey(venueId, 'png'),
        },
      });
      const court = await fixtures.createCourt(venueId, 'MAINTENANCE');
      await agent()
        .patch(`/courts/${court.id}`)
        .set('Cookie', owner.cookie)
        .send({ status: 'ACTIVE' })
        .expect(200);
      expect(await status(venueId)).toBe('ACTIVE');
    });

    it('activates when an active court is created after rates and QR are ready', async () => {
      const { venueId } = await pendingVenue();
      await fixtures.db.venue.update({
        where: { id: venueId },
        data: {
          hourlyRate: '800.00',
          paymentQrKey: qrKey(venueId, 'png'),
        },
      });
      await createCourt(venueId);
      expect(await status(venueId)).toBe('ACTIVE');
    });

    it('does not fail court creation when activation persistence fails', async () => {
      const { venueId } = await pendingVenue();
      await fixtures.db.venue.update({
        where: { id: venueId },
        data: {
          hourlyRate: '800.00',
          paymentQrKey: qrKey(venueId, 'png'),
        },
      });
      const activation = jest
        .spyOn(app.get(VenueActivationRepository), 'activateIfReady')
        .mockRejectedValue(new Error('database unavailable'));
      try {
        await createCourt(venueId, 'Court survives activation failure');
        expect(await status(venueId)).toBe('PENDING');
      } finally {
        activation.mockRestore();
      }
    });

    it('does not fail payment-settings save when activation persistence fails', async () => {
      const { venueId } = await pendingVenue();
      await fixtures.createCourt(venueId);
      await fixtures.db.venue.update({
        where: { id: venueId },
        data: { paymentQrKey: qrKey(venueId, 'png') },
      });
      const activation = jest
        .spyOn(app.get(VenueActivationRepository), 'activateIfReady')
        .mockRejectedValue(new Error('database unavailable'));
      try {
        await setRates(venueId);
        expect(await status(venueId)).toBe('PENDING');
        const venue = await fixtures.db.venue.findUniqueOrThrow({
          where: { id: venueId },
          select: { hourlyRate: true },
        });
        expect(venue.hourlyRate?.toFixed(2)).toBe('800.00');
      } finally {
        activation.mockRestore();
      }
    });

    it.each(['rate', 'QR', 'active court'] as const)(
      'stays pending while %s is missing',
      async (missing) => {
        const { venueId } = await pendingVenue();
        const court = await fixtures.createCourt(
          venueId,
          missing === 'active court' ? 'MAINTENANCE' : 'ACTIVE',
        );
        await fixtures.db.venue.update({
          where: { id: venueId },
          data: {
            hourlyRate: missing === 'rate' ? null : '800.00',
            paymentQrKey: missing === 'QR' ? null : qrKey(venueId, 'png'),
          },
        });
        await updateCourt(court.id);
        expect(await status(venueId)).toBe('PENDING');
      },
    );

    it.each([
      ['SUSPENDED', 'ACTIVE'],
      ['INACTIVE', 'ACTIVE'],
      ['PENDING', 'SUSPENDED'],
      ['PENDING', 'INACTIVE'],
      ['SUSPENDED', 'SUSPENDED'],
      ['INACTIVE', 'INACTIVE'],
      ['ACTIVE', 'ACTIVE'],
      ['PENDING', 'PENDING'],
    ] as const)(
      'does not activate venue status %s under tenant status %s',
      async (venueStatus, tenantStatus) => {
        const { venueId } = await pendingVenue({ venueStatus, tenantStatus });
        const court = await fixtures.createCourt(venueId);
        await fixtures.db.venue.update({
          where: { id: venueId },
          data: {
            hourlyRate: '800.00',
            paymentQrKey: qrKey(venueId, 'png'),
          },
        });
        await updateCourt(court.id);
        expect(await status(venueId)).toBe(venueStatus);
      },
    );
  },
);
