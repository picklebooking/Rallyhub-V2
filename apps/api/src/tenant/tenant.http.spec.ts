import { jest } from '@jest/globals';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const deniedRoles = [
  'customer',
  'owner',
  'staff',
  'venueStaff',
  'inactiveOwner',
  'inactiveStaff',
  'otherOwner',
] as const;
type Role = (typeof deniedRoles)[number] | 'admin';

describeIfDb('Tenant HTTP authorization (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let tenantId: string;
  const actors = {} as Record<Role, HttpTestSession>;

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    tenantId = (await fixtures.createTenant()).id;
    const otherTenantId = (await fixtures.createTenant()).id;
    const venueId = (await fixtures.createVenue(tenantId)).id;
    for (const role of [...deniedRoles, 'admin'] as const) {
      actors[role] = await fixtures.signUp(app);
    }
    await fixtures.addMember(actors.owner.userId, tenantId, 'OWNER');
    await fixtures.addMember(actors.staff.userId, tenantId, 'STAFF');
    await fixtures.addMember(
      actors.venueStaff.userId,
      tenantId,
      'STAFF',
      venueId,
    );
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
    await fixtures.addMember(actors.otherOwner.userId, otherTenantId, 'OWNER');
    await fixtures.makePlatformAdmin(actors.admin.userId);
  });

  afterAll(() => teardownHttpSuite(app, fixtures));

  it.each(deniedRoles)(
    'denies tenant creation by %s, including spoofed authority',
    async (role) => {
      const email = `tenant-${randomUUID()}@example.com`;
      const response = await request(app.getHttpServer() as Server)
        .post('/v1/tenant/create')
        .set('Cookie', actors[role].cookie)
        .send({
          email,
          tenantName: 'Forbidden tenant',
          phone: '123456789',
          actorId: actors.admin.userId,
          isPlatformAdmin: true,
        });
      const created = await fixtures.db.tenant.findFirst({
        where: { email },
        select: { id: true },
      });
      if (created) fixtures.trackTenant(created.id);
      expect(response.status).toBe(403);
      expect(created).toBeNull();
    },
  );

  it('allows a platform admin to create a tenant', async () => {
    const email = `tenant-${randomUUID()}@example.com`;
    const response = await request(app.getHttpServer() as Server)
      .post('/v1/tenant/create')
      .set('Cookie', actors.admin.cookie)
      .send({ email, tenantName: 'Admin tenant', phone: '123456789' });
    const created = await fixtures.db.tenant.findFirst({
      where: { email },
      select: { id: true },
    });
    if (created) fixtures.trackTenant(created.id);
    expect(response.status).toBe(201);
    expect(created).not.toBeNull();
  });

  describe.each(['status', 'delete'] as const)('%s management', (operation) => {
    it.each(deniedRoles)('denies %s and preserves the tenant', async (role) => {
      const target = await fixtures.createTenant();
      // Test each role against its own scope as well as the cross-tenant target.
      const id = [
        'owner',
        'staff',
        'venueStaff',
        'inactiveOwner',
        'inactiveStaff',
      ].includes(role)
        ? tenantId
        : target.id;
      const before = await fixtures.db.tenant.findUniqueOrThrow({
        where: { id },
      });
      const agent = request(app.getHttpServer() as Server);
      const response =
        operation === 'status'
          ? await agent
              .patch(`/v1/tenant/patch/${id}/status`)
              .set('Cookie', actors[role].cookie)
              .send({ status: 'ACTIVE' })
          : await agent
              .delete(`/v1/tenant/delete/${id}`)
              .set('Cookie', actors[role].cookie);
      expect(response.status).toBe(403);
      expect(
        await fixtures.db.tenant.findUniqueOrThrow({ where: { id } }),
      ).toEqual(before);
    });

    it('allows platform admins', async () => {
      const { id } = await fixtures.createTenant();
      const agent = request(app.getHttpServer() as Server);
      const response =
        operation === 'status'
          ? await agent
              .patch(`/v1/tenant/patch/${id}/status`)
              .set('Cookie', actors.admin.cookie)
              .send({ status: 'ACTIVE' })
          : await agent
              .delete(`/v1/tenant/delete/${id}`)
              .set('Cookie', actors.admin.cookie);
      expect(response.status).toBe(200);
      expect(
        (await fixtures.db.tenant.findUniqueOrThrow({ where: { id } })).status,
      ).toBe(operation === 'status' ? 'ACTIVE' : 'INACTIVE');
    });

    it('returns 404 before checking permissions for an unknown tenant', async () => {
      const id = randomUUID();
      const agent = request(app.getHttpServer() as Server);
      const response =
        operation === 'status'
          ? await agent
              .patch(`/v1/tenant/patch/${id}/status`)
              .set('Cookie', actors.customer.cookie)
              .send({ status: 'ACTIVE' })
          : await agent
              .delete(`/v1/tenant/delete/${id}`)
              .set('Cookie', actors.customer.cookie);
      expect(response.status).toBe(404);
    });
  });

  it.each(deniedRoles.filter((role) => role !== 'owner'))(
    'denies details changes by %s and preserves the tenant',
    async (role) => {
      const before = await fixtures.db.tenant.findUniqueOrThrow({
        where: { id: tenantId },
      });
      const response = await request(app.getHttpServer() as Server)
        .patch(`/v1/tenant/patch/${tenantId}`)
        .set('Cookie', actors[role].cookie)
        .send({ tenantName: 'Forbidden rename', actorId: actors.admin.userId });
      expect(response.status).toBe(403);
      expect(
        await fixtures.db.tenant.findUniqueOrThrow({ where: { id: tenantId } }),
      ).toEqual(before);
    },
  );

  it.each(['owner', 'admin'] as const)(
    'allows %s to update PENDING tenant details',
    async (role) => {
      await fixtures.db.tenant.update({
        where: { id: tenantId },
        data: { status: 'PENDING' },
      });
      await request(app.getHttpServer() as Server)
        .patch(`/v1/tenant/patch/${tenantId}`)
        .set('Cookie', actors[role].cookie)
        .send({ tenantName: `Updated by ${role}` })
        .expect(200);
      expect(
        (
          await fixtures.db.tenant.findUniqueOrThrow({
            where: { id: tenantId },
          })
        ).name,
      ).toBe(`Updated by ${role}`);
    },
  );

  it('returns 404 for unknown tenant details before checking permissions', async () => {
    await request(app.getHttpServer() as Server)
      .patch(`/v1/tenant/patch/${randomUUID()}`)
      .set('Cookie', actors.customer.cookie)
      .send({ tenantName: 'Missing' })
      .expect(404);
  });

  describe('GET /v1/tenant/find/:id', () => {
    const readable = ['admin', 'owner', 'staff', 'venueStaff'] as const;
    const refused = [
      'customer',
      'inactiveOwner',
      'inactiveStaff',
      'otherOwner',
    ] as const;

    it.each(readable)('lets %s read the tenant', async (role) => {
      const response = await request(app.getHttpServer() as Server)
        .get(`/v1/tenant/find/${tenantId}/`)
        .set('Cookie', actors[role].cookie);
      expect(response.status).toBe(200);
      const body = response.body as { data: { id: string } };
      expect(body.data.id).toBe(tenantId);
    });

    it.each(refused)('denies %s reading the tenant', async (role) => {
      await request(app.getHttpServer() as Server)
        .get(`/v1/tenant/find/${tenantId}/`)
        .set('Cookie', actors[role].cookie)
        .expect(403);
    });

    it('requires a session', async () => {
      await request(app.getHttpServer() as Server)
        .get(`/v1/tenant/find/${tenantId}/`)
        .expect(401);
    });

    it('returns 404 for a platform admin and an unknown tenant', async () => {
      await request(app.getHttpServer() as Server)
        .get(`/v1/tenant/find/${randomUUID()}/`)
        .set('Cookie', actors.admin.cookie)
        .expect(404);
    });

    it('returns 403 for a non-admin and an unknown tenant', async () => {
      await request(app.getHttpServer() as Server)
        .get(`/v1/tenant/find/${randomUUID()}/`)
        .set('Cookie', actors.owner.cookie)
        .expect(403);
    });

    it('rejects an invalid status filter with 400 listing the allowed values', async () => {
      const response = await request(app.getHttpServer() as Server)
        .get(`/v1/tenant/find/${tenantId}/?status=BOGUS`)
        .set('Cookie', actors.admin.cookie);
      expect(response.status).toBe(400);
      expect(JSON.stringify(response.body)).toContain('ACTIVE');
    });

    it('still filters by a valid status', async () => {
      const { status } = await fixtures.db.tenant.findUniqueOrThrow({
        where: { id: tenantId },
      });
      const other = status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await request(app.getHttpServer() as Server)
        .get(`/v1/tenant/find/${tenantId}/?status=${status}`)
        .set('Cookie', actors.admin.cookie)
        .expect(200);
      await request(app.getHttpServer() as Server)
        .get(`/v1/tenant/find/${tenantId}/?status=${other}`)
        .set('Cookie', actors.admin.cookie)
        .expect(404);
    });
  });
  it('audits all tenant writes and rolls back status when the audit fails', async () => {
    const result = await request(app.getHttpServer() as Server)
      .post('/v1/tenant/create')
      .set('Cookie', actors.admin.cookie)
      .send({
        email: `audit-${randomUUID()}@example.com`,
        tenantName: 'Audited tenant',
        phone: '+639171234567',
      })
      .expect(201);
    const created = (result.body as { data: { id: string } }).data;
    // The existing response wrapper stores its payload under data.
    fixtures.trackTenant(created.id);
    await request(app.getHttpServer() as Server)
      .patch(`/v1/tenant/patch/${created.id}`)
      .set('Cookie', actors.admin.cookie)
      .send({ tenantName: 'Updated tenant', phone: '+639171234568' })
      .expect(200);
    await request(app.getHttpServer() as Server)
      .patch(`/v1/tenant/patch/${created.id}`)
      .set('Cookie', actors.admin.cookie)
      .send({ phone: '+639181234568' })
      .expect(200);
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));
    try {
      await request(app.getHttpServer() as Server)
        .patch(`/v1/tenant/patch/${created.id}/status`)
        .set('Cookie', actors.admin.cookie)
        .send({ status: 'ACTIVE' })
        .expect(500);
      expect(
        (
          await fixtures.db.tenant.findUniqueOrThrow({
            where: { id: created.id },
          })
        ).status,
      ).toBe('PENDING');
    } finally {
      record.mockRestore();
    }
    await request(app.getHttpServer() as Server)
      .patch(`/v1/tenant/patch/${created.id}/status`)
      .set('Cookie', actors.admin.cookie)
      .send({ status: 'ACTIVE' })
      .expect(200);
    await request(app.getHttpServer() as Server)
      .delete(`/v1/tenant/delete/${created.id}`)
      .set('Cookie', actors.admin.cookie)
      .expect(200);
    const entries = await fixtures.db.activityLog.findMany({
      where: { tenantId: created.id },
      orderBy: { seq: 'asc' },
    });
    expect(entries.map((e) => e.action)).toEqual([
      'TENANT_CREATED',
      'TENANT_UPDATED',
      'TENANT_UPDATED',
      'TENANT_STATUS_CHANGED',
      'TENANT_DELETED',
    ]);
    for (const entry of entries) {
      expect(entry).toMatchObject({
        actorRole: 'PLATFORM_ADMIN',
        actorId: actors.admin.userId,
        venueId: null,
      });
      expect(JSON.stringify(entry.after)).not.toContain('+63917123456');
    }
    expect(entries[2]).toMatchObject({
      before: { phone: '••••4568' },
      after: { phone: '••••4568' },
    });
    expect(entries[4]).toMatchObject({
      before: { status: 'ACTIVE' },
      after: { status: 'INACTIVE' },
    });
  });
});
