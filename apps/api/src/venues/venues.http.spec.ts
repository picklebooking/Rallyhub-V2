import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const roles = [
  'owner',
  'staff',
  'venueStaff',
  'customer',
  'otherOwner',
  'inactiveOwner',
  'inactiveStaff',
  'admin',
] as const;
type Role = (typeof roles)[number];

describeIfDb('Venues HTTP authorization (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let tenantId: string;
  let otherTenantId: string;
  const actors = {} as Record<Role, HttpTestSession>;

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    tenantId = (await fixtures.createTenant()).id;
    otherTenantId = (await fixtures.createTenant()).id;
    for (const role of roles) {
      actors[role] = await fixtures.signUp(app);
    }
    await fixtures.addMember(actors.owner.userId, tenantId, 'OWNER');
    await fixtures.addMember(actors.staff.userId, tenantId, 'STAFF');
    await fixtures.addMember(actors.otherOwner.userId, otherTenantId, 'OWNER');
    await fixtures.addMember(
      actors.inactiveOwner.userId,
      tenantId,
      'OWNER',
      null,
      false,
    );
    await fixtures.addMember(
      actors.inactiveStaff.userId,
      tenantId,
      'STAFF',
      null,
      false,
    );
    await fixtures.makePlatformAdmin(actors.admin.userId);
  });

  afterAll(() => teardownHttpSuite(app, fixtures));

  it.each(roles)(
    'checks %s creation permission and persisted state',
    async (role) => {
      if (role === 'venueStaff') {
        const venue = await fixtures.createVenue(tenantId);
        await fixtures.addMember(
          actors[role].userId,
          tenantId,
          'STAFF',
          venue.id,
        );
      }
      const slug = `venue-${randomUUID()}`;
      const response = await request(app.getHttpServer() as Server)
        .post('/venues')
        .set('Cookie', actors[role].cookie)
        .set('X-Tenant-Id', tenantId)
        .send({ name: 'Created venue', slug, actorId: actors.admin.userId });
      const created = await fixtures.db.venue.findUnique({ where: { slug } });
      const allowed = ['owner', 'staff', 'admin'].includes(role);
      expect(response.status).toBe(allowed ? 201 : 403);
      if (allowed) expect(created?.tenantId).toBe(tenantId);
      else expect(created).toBeNull();
    },
  );

  it('denies owner creation with a foreign tenant header without creating a row', async () => {
    const slug = `venue-${randomUUID()}`;
    const response = await request(app.getHttpServer() as Server)
      .post('/venues')
      .set('Cookie', actors.owner.cookie)
      .set('X-Tenant-Id', otherTenantId)
      .send({ name: 'Foreign venue', slug });
    expect(response.status).toBe(403);
    expect(await fixtures.db.venue.findUnique({ where: { slug } })).toBeNull();
  });

  it.each(['staff', 'owner', 'admin'] as const)(
    'status change by %s',
    async (role) => {
      const target = await fixtures.createVenue(tenantId);
      const response = await request(app.getHttpServer() as Server)
        .patch(`/venues/${target.id}`)
        .set('Cookie', actors[role].cookie)
        .send({ status: 'INACTIVE' });
      expect(response.status).toBe(role === 'admin' ? 200 : 403);
      expect(
        (
          await fixtures.db.venue.findUniqueOrThrow({
            where: { id: target.id },
          })
        ).status,
      ).toBe(role === 'admin' ? 'INACTIVE' : 'PENDING');
    },
  );

  describe.each(['update', 'delete'] as const)('%s', (operation) => {
    it.each(roles)(
      'checks %s against database resource scope despite spoofed headers',
      async (role) => {
        const target = await fixtures.createVenue(tenantId);
        if (role === 'venueStaff') {
          await fixtures.addMember(
            actors[role].userId,
            tenantId,
            'STAFF',
            target.id,
          );
        }
        const before = await fixtures.db.venue.findUniqueOrThrow({
          where: { id: target.id },
        });
        const agent = request(app.getHttpServer() as Server);
        const response =
          operation === 'update'
            ? await agent
                .patch(`/venues/${target.id}`)
                .set('Cookie', actors[role].cookie)
                .set('X-Tenant-Id', otherTenantId)
                .send({ name: 'Updated venue', actorId: actors.admin.userId })
            : await agent
                .delete(`/venues/${target.id}`)
                .set('Cookie', actors[role].cookie)
                .set('X-Tenant-Id', otherTenantId);
        const allowed = (
          operation === 'delete'
            ? ['owner', 'admin']
            : ['owner', 'staff', 'venueStaff', 'admin']
        ).includes(role);
        expect(response.status).toBe(
          allowed ? (operation === 'update' ? 200 : 204) : 403,
        );
        const after = await fixtures.db.venue.findUnique({
          where: { id: target.id },
        });
        if (!allowed) expect(after).toEqual(before);
        else if (operation === 'delete') expect(after).toBeNull();
        else expect(after?.name).toBe('Updated venue');
      },
    );

    it('denies venue staff access to a sibling venue and preserves it', async () => {
      const target = await fixtures.createVenue(tenantId);
      const before = await fixtures.db.venue.findUniqueOrThrow({
        where: { id: target.id },
      });
      const agent = request(app.getHttpServer() as Server);
      const response =
        operation === 'update'
          ? await agent
              .patch(`/venues/${target.id}`)
              .set('Cookie', actors.venueStaff.cookie)
              .send({ name: 'Forbidden' })
          : await agent
              .delete(`/venues/${target.id}`)
              .set('Cookie', actors.venueStaff.cookie);
      expect(response.status).toBe(403);
      expect(
        await fixtures.db.venue.findUnique({ where: { id: target.id } }),
      ).toEqual(before);
    });

    it('returns 404 before permission checks for a customer and missing venue', async () => {
      const agent = request(app.getHttpServer() as Server);
      const response =
        operation === 'update'
          ? await agent
              .patch(`/venues/${randomUUID()}`)
              .set('Cookie', actors.customer.cookie)
              .send({ name: 'Missing' })
          : await agent
              .delete(`/venues/${randomUUID()}`)
              .set('Cookie', actors.customer.cookie);
      expect(response.status).toBe(404);
    });
  });
  describe('venue reads are scoped to managers', () => {
    type VenueListBody = { venues: { id: string }[] };
    let ownVenueId: string;
    let siblingVenueId: string;
    let otherTenantVenueId: string;
    let ownSlug: string;
    let pinnedStaff: HttpTestSession;

    beforeAll(async () => {
      ownVenueId = (await fixtures.createVenue(tenantId, { status: 'PENDING' }))
        .id;
      siblingVenueId = (await fixtures.createVenue(tenantId)).id;
      otherTenantVenueId = (
        await fixtures.createVenue(otherTenantId, { status: 'PENDING' })
      ).id;
      ownSlug = (
        await fixtures.db.venue.findUniqueOrThrow({
          where: { id: ownVenueId },
          select: { slug: true },
        })
      ).slug;
      pinnedStaff = await fixtures.signUp(app);
      await fixtures.addMember(
        pinnedStaff.userId,
        tenantId,
        'STAFF',
        ownVenueId,
      );
    });

    const get = (path: string, actor: HttpTestSession) =>
      request(app.getHttpServer() as Server)
        .get(path)
        .set('Cookie', actor.cookie);

    it('lets a manager read their own venue by id and slug', async () => {
      await get(`/venues/${ownVenueId}`, actors.owner).expect(200);
      await get(`/venues/by-slug/${ownSlug}`, actors.owner).expect(200);
    });

    it.each(['customer', 'otherOwner', 'inactiveOwner'] as const)(
      'hides a venue from %s, who does not manage it, behind a 404',
      async (role) => {
        await get(`/venues/${ownVenueId}`, actors[role]).expect(404);
        await get(`/venues/by-slug/${ownSlug}`, actors[role]).expect(404);
      },
    );

    it('answers an unknown venue and an unmanageable one the same way', async () => {
      const missing = await get(`/venues/${randomUUID()}`, actors.otherOwner);
      const hidden = await get(`/venues/${ownVenueId}`, actors.otherOwner);
      expect(missing.status).toBe(hidden.status);
    });

    it('limits venue-pinned staff to their own venue within a tenant', async () => {
      await get(`/venues/${ownVenueId}`, pinnedStaff).expect(200);
      await get(`/venues/${siblingVenueId}`, pinnedStaff).expect(404);
    });

    it('lists only the venues the caller manages', async () => {
      const ids = async (actor: HttpTestSession): Promise<string[]> => {
        const response = await get('/venues', actor).expect(200);
        return (response.body as VenueListBody).venues.map((v) => v.id);
      };
      expect(await ids(actors.customer)).toEqual([]);
      expect(await ids(pinnedStaff)).toEqual([ownVenueId]);
      const owner = await ids(actors.owner);
      expect(owner).toEqual(
        expect.arrayContaining([ownVenueId, siblingVenueId]),
      );
      expect(owner).not.toContain(otherTenantVenueId);
      const other = await ids(actors.otherOwner);
      expect(other).toContain(otherTenantVenueId);
      expect(other).not.toContain(ownVenueId);
    });

    it('lets a platform admin read and list every tenant', async () => {
      await get(`/venues/${ownVenueId}`, actors.admin).expect(200);
      const response = await get('/venues', actors.admin).expect(200);
      const ids = (response.body as VenueListBody).venues.map((v) => v.id);
      expect(ids).toEqual(
        expect.arrayContaining([ownVenueId, otherTenantVenueId]),
      );
    });
  });
});
