import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { StorageService } from '../storage/storage.service';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';
import { settingsBody } from './venue-booking-settings.test-support';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb('Venue and court activity (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let owner: HttpTestSession;
  let tenantId: string;
  const agent = () => request(app.getHttpServer() as Server);
  const entries = (where: Record<string, unknown>) =>
    fixtures.db.activityLog.findMany({
      where: { tenantId, ...where },
      orderBy: { seq: 'asc' },
    });
  const failNextAudit = () =>
    jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    owner = await fixtures.signUp(app, { name: 'Venue Owner' });
    tenantId = (await fixtures.createTenant('ACTIVE')).id;
    await fixtures.addMember(owner.userId, tenantId, 'OWNER');
  });
  afterAll(async () => {
    await fixtures.db.activityLog.deleteMany({ where: { tenantId } });
    await teardownHttpSuite(app, fixtures);
  });

  describe('venue details', () => {
    let venueId: string;
    const slug = `act-${randomUUID().slice(0, 8)}`;

    it('logs venue creation with the actor and a name snapshot', async () => {
      const response = await agent()
        .post('/venues')
        .set('Cookie', owner.cookie)
        .set('X-Tenant-Id', tenantId)
        .send({ name: 'Audit Hall', slug })
        .expect(201);
      venueId = (response.body as { id: string }).id;
      const [entry, ...rest] = await entries({ action: 'VENUE_CREATED' });
      expect(rest).toHaveLength(0);
      expect(entry).toMatchObject({
        venueId,
        actorId: owner.userId,
        actorRole: 'OWNER',
        entityLabel: 'Audit Hall',
        metadata: { venueName: 'Audit Hall' },
        after: { name: 'Audit Hall', slug },
      });
    });

    it('logs only the fields that changed and masks the phone', async () => {
      await agent()
        .patch(`/venues/${venueId}`)
        .set('Cookie', owner.cookie)
        .send({ name: 'Audit Hall North', phone: '+63 917 123 4567' })
        .expect(200);
      const [entry] = await entries({ action: 'VENUE_UPDATED', venueId });
      expect(entry.before).toMatchObject({ name: 'Audit Hall' });
      expect(entry.after).toMatchObject({ name: 'Audit Hall North' });
      expect(
        JSON.stringify([entry.before, entry.after, entry.metadata]),
      ).not.toContain('917 123');
      expect((entry.after as Record<string, unknown>).phone).toBe('••••4567');
      expect(entry.after).not.toHaveProperty('slug');
    });

    it('writes nothing when an update changes no value', async () => {
      const before = await entries({ action: 'VENUE_UPDATED', venueId });
      await agent()
        .patch(`/venues/${venueId}`)
        .set('Cookie', owner.cookie)
        .send({ name: 'Audit Hall North' })
        .expect(200);
      expect(await entries({ action: 'VENUE_UPDATED', venueId })).toHaveLength(
        before.length,
      );
    });

    it('rolls the update back when the audit insert fails', async () => {
      const record = failNextAudit();
      try {
        await agent()
          .patch(`/venues/${venueId}`)
          .set('Cookie', owner.cookie)
          .send({ name: 'Should Not Stick' })
          .expect(500);
      } finally {
        record.mockRestore();
      }
      const venue = await fixtures.db.venue.findUniqueOrThrow({
        where: { id: venueId },
      });
      expect(venue.name).toBe('Audit Hall North');
    });

    it('logs deletion with the venue name kept in the entry', async () => {
      await agent()
        .delete(`/venues/${venueId}`)
        .set('Cookie', owner.cookie)
        .expect(204);
      const [entry] = await entries({ action: 'VENUE_DELETED', venueId });
      expect(entry).toMatchObject({
        actorId: owner.userId,
        before: { name: 'Audit Hall North', slug },
        metadata: { venueName: 'Audit Hall North' },
      });
    });
  });

  describe('booking settings', () => {
    let venueId: string;
    beforeAll(async () => {
      venueId = (await fixtures.createVenue(tenantId)).id;
    });

    it('logs the changed rules, naming each changed day', async () => {
      await agent()
        .put(`/venues/${venueId}/booking-settings`)
        .set('Cookie', owner.cookie)
        .send(settingsBody())
        .expect(200);
      const [entry, ...rest] = await entries({
        action: 'BOOKING_SETTINGS_UPDATED',
        venueId,
      });
      expect(rest).toHaveLength(0);
      expect(entry.before).toMatchObject({
        maxDurationHours: 8,
        horizonDays: 60,
      });
      expect(entry.after).toMatchObject({
        maxDurationHours: 3,
        horizonDays: 7,
        startAlignment: 'HALF_HOUR',
        tuesdayHours: 'Closed',
        mondayHours: '06:30 to 00:00',
      });
    });

    it('does not log a save that changes nothing', async () => {
      await agent()
        .put(`/venues/${venueId}/booking-settings`)
        .set('Cookie', owner.cookie)
        .send(settingsBody())
        .expect(200);
      expect(
        await entries({ action: 'BOOKING_SETTINGS_UPDATED', venueId }),
      ).toHaveLength(1);
    });

    it('rolls the settings back when the audit insert fails', async () => {
      const record = failNextAudit();
      try {
        await agent()
          .put(`/venues/${venueId}/booking-settings`)
          .set('Cookie', owner.cookie)
          .send({ ...settingsBody(), horizonDays: 30 })
          .expect(500);
      } finally {
        record.mockRestore();
      }
      const saved = await fixtures.db.venueBookingSettings.findUniqueOrThrow({
        where: { venueId },
      });
      expect(saved.horizonDays).toBe(7);
    });

    it('logs a reset once and nothing when there is nothing to reset', async () => {
      await agent()
        .delete(`/venues/${venueId}/booking-settings`)
        .set('Cookie', owner.cookie)
        .expect(204);
      await agent()
        .delete(`/venues/${venueId}/booking-settings`)
        .set('Cookie', owner.cookie)
        .expect(204);
      const resets = await entries({
        action: 'BOOKING_SETTINGS_RESET',
        venueId,
      });
      expect(resets).toHaveLength(1);
      expect(resets[0].before).toMatchObject({ horizonDays: 7 });
      expect(resets[0].after).toMatchObject({ horizonDays: 60 });
    });
  });

  describe('venue images', () => {
    it('logs a removed logo without exposing the storage key', async () => {
      const venueId = (await fixtures.createVenue(tenantId)).id;
      const key = `venues/${venueId}/logo/${randomUUID()}.png`;
      await fixtures.db.venue.update({
        where: { id: venueId },
        data: { logo: key },
      });
      const storage = app.get(StorageService);
      const deleteObject = jest
        .spyOn(storage, 'deleteObject')
        .mockResolvedValue(undefined);
      const publicUrl = jest
        .spyOn(storage, 'publicUrl')
        .mockResolvedValue('https://example.test/x.png');
      try {
        await agent()
          .delete(`/venues/${venueId}/images/logo`)
          .set('Cookie', owner.cookie)
          .expect(200);
      } finally {
        deleteObject.mockRestore();
        publicUrl.mockRestore();
      }
      const [entry, ...rest] = await entries({
        action: 'VENUE_IMAGE_REMOVED',
        venueId,
      });
      expect(rest).toHaveLength(0);
      expect(entry).toMatchObject({
        actorId: owner.userId,
        summary: 'Venue logo removed',
        before: { hasLogo: true },
        after: { hasLogo: false },
      });
      expect(
        JSON.stringify([entry.before, entry.after, entry.metadata]),
      ).not.toContain(key);
    });
  });

  describe('courts and activation', () => {
    let venueId: string;
    let courtId: string;
    beforeAll(async () => {
      venueId = (await fixtures.createVenue(tenantId)).id;
      await fixtures.db.venue.update({
        where: { id: venueId },
        data: { hourlyRate: '800.00', paymentQrKey: `qr/${randomUUID()}.png` },
      });
    });

    it('logs court creation and activates the ready venue exactly once', async () => {
      const response = await agent()
        .post('/courts')
        .set('Cookie', owner.cookie)
        .set('X-Venue-Id', venueId)
        .send({ name: 'Court Alpha' })
        .expect(201);
      courtId = (response.body as { id: string }).id;
      const created = await entries({ action: 'COURT_CREATED', venueId });
      expect(created).toHaveLength(1);
      expect(created[0]).toMatchObject({
        entityType: 'Court',
        entityId: courtId,
        entityLabel: 'Court Alpha',
        actorId: owner.userId,
        after: { name: 'Court Alpha', status: 'ACTIVE' },
      });
      const activated = await entries({ action: 'VENUE_ACTIVATED', venueId });
      expect(activated).toHaveLength(1);
      expect(activated[0]).toMatchObject({
        actorId: owner.userId,
        before: { status: 'PENDING' },
        after: { status: 'ACTIVE' },
      });

      await agent()
        .post('/courts')
        .set('Cookie', owner.cookie)
        .set('X-Venue-Id', venueId)
        .send({ name: 'Court Beta' })
        .expect(201);
      expect(
        await entries({ action: 'VENUE_ACTIVATED', venueId }),
      ).toHaveLength(1);
    });

    it('logs only changed court fields and skips a no-op update', async () => {
      await agent()
        .patch(`/courts/${courtId}`)
        .set('Cookie', owner.cookie)
        .send({ name: 'Court Alpha', status: 'MAINTENANCE' })
        .expect(200);
      const updates = await entries({ action: 'COURT_UPDATED', venueId });
      expect(updates).toHaveLength(1);
      expect(updates[0].before).toEqual({ status: 'ACTIVE' });
      expect(updates[0].after).toEqual({ status: 'MAINTENANCE' });
      await agent()
        .patch(`/courts/${courtId}`)
        .set('Cookie', owner.cookie)
        .send({ name: 'Court Alpha', status: 'MAINTENANCE' })
        .expect(200);
      expect(await entries({ action: 'COURT_UPDATED', venueId })).toHaveLength(
        1,
      );
    });

    it('rolls a court change back when the audit insert fails', async () => {
      const record = failNextAudit();
      try {
        await agent()
          .patch(`/courts/${courtId}`)
          .set('Cookie', owner.cookie)
          .send({ name: 'Never Saved' })
          .expect(500);
      } finally {
        record.mockRestore();
      }
      const court = await fixtures.db.court.findUniqueOrThrow({
        where: { id: courtId },
      });
      expect(court.name).toBe('Court Alpha');
    });

    it('logs court deletion', async () => {
      await agent()
        .delete(`/courts/${courtId}`)
        .set('Cookie', owner.cookie)
        .expect(204);
      const [entry] = await entries({ action: 'COURT_DELETED', venueId });
      expect(entry).toMatchObject({
        entityId: courtId,
        before: { name: 'Court Alpha', status: 'MAINTENANCE' },
        actorId: owner.userId,
      });
    });
  });
});
