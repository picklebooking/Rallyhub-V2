import { jest } from '@jest/globals';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type {
  CreateOwnerInviteResponse,
  ListOwnerInvitesResponse,
} from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { hashInviteToken } from './owner-invite.rules';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb('Owner invite admin API (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let admin: HttpTestSession;
  let player: HttpTestSession;
  const createdIds = new Set<string>();

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    [admin, player] = await Promise.all([
      fixtures.signUp(app),
      fixtures.signUp(app),
    ]);
    await fixtures.makePlatformAdmin(admin.userId);
  });

  afterAll(async () => {
    if (fixtures) {
      await fixtures.db.ownerInvite.deleteMany({
        where: {
          OR: [{ createdById: admin.userId }, { id: { in: [...createdIds] } }],
        },
      });
    }
    await teardownHttpSuite(app, fixtures);
  });

  const agent = () => request(app.getHttpServer() as Server);
  const path = '/v1/admin/owner-invites';

  async function mint(
    input: Record<string, unknown> = {},
  ): Promise<CreateOwnerInviteResponse> {
    const response = await agent()
      .post(path)
      .set('Cookie', admin.cookie)
      .send(input)
      .expect(201);
    const body = response.body as CreateOwnerInviteResponse;
    createdIds.add(body.id);
    return body;
  }

  it('requires platform-admin authorization on create, list, and revoke', async () => {
    await agent().post(path).set('Cookie', player.cookie).send({}).expect(403);
    await agent().get(path).set('Cookie', player.cookie).expect(403);
    await agent()
      .delete(`${path}/${randomUUID()}`)
      .set('Cookie', player.cookie)
      .expect(403);
  });

  it('mints a one-time token and stores only its hash with normalized email', async () => {
    const result = await mint({
      email: '  Owner@Example.COM ',
      note: 'offline payment 123',
      expiresInDays: 7,
    });
    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(result).toMatchObject({
      path: `/onboard?invite=${result.token}`,
    });
    const stored = await fixtures.db.ownerInvite.findUniqueOrThrow({
      where: { id: result.id },
    });
    expect(stored).toMatchObject({
      email: 'owner@example.com',
      note: 'offline payment 123',
      createdById: admin.userId,
      tokenHash: hashInviteToken(result.token),
    });
    expect(stored.tokenHash).not.toBe(result.token);
  });

  it.each([0, -1, 61, 1.5, '7'])(
    'rejects invalid expiresInDays %j',
    async (days) => {
      await agent()
        .post(path)
        .set('Cookie', admin.cookie)
        .send({ expiresInDays: days })
        .expect(400);
    },
  );

  it('rejects an invite note longer than 500 characters', async () => {
    await agent()
      .post(path)
      .set('Cookie', admin.cookie)
      .send({ note: 'x'.repeat(501) })
      .expect(400);
  });

  it('defaults expiry to 14 days and lowercases a supplied email', async () => {
    const before = Date.now();
    const result = await mint({ email: 'OWNER@EXAMPLE.COM' });
    const expiry = new Date(result.expiresAt).getTime();
    expect(expiry - before).toBeGreaterThan(13 * 24 * 60 * 60 * 1000);
    expect(expiry - before).toBeLessThan(15 * 24 * 60 * 60 * 1000);
    const invite = await fixtures.db.ownerInvite.findUniqueOrThrow({
      where: { id: result.id },
    });
    expect(invite.email).toBe('owner@example.com');
  });

  it('lists derived statuses without returning raw tokens or hashes', async () => {
    const created = await mint({ email: 'owner@example.com' });
    const response = await agent()
      .get(path)
      .set('Cookie', admin.cookie)
      .expect(200);
    const invites = (response.body as ListOwnerInvitesResponse).invites;
    const current = invites.find((invite) => invite.id === created.id);
    expect(current).toMatchObject({
      id: created.id,
      email: 'owner@example.com',
      status: 'UNUSED',
      createdBy: { email: admin.email },
      tenant: null,
    });
    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toContain(created.token);
    expect(serialized).not.toContain(hashInviteToken(created.token));
  });

  it('revokes an unused invite once, returns 409 after that, and 404 for unknown ids', async () => {
    const created = await mint();
    await agent()
      .delete(`${path}/${created.id}`)
      .set('Cookie', admin.cookie)
      .expect(204);
    const stored = await fixtures.db.ownerInvite.findUniqueOrThrow({
      where: { id: created.id },
    });
    expect(stored.revokedAt).toBeInstanceOf(Date);
    await agent()
      .delete(`${path}/${created.id}`)
      .set('Cookie', admin.cookie)
      .expect(409);
    await agent()
      .delete(`${path}/${randomUUID()}`)
      .set('Cookie', admin.cookie)
      .expect(404);
  });

  it('does not revoke a redeemed invite', async () => {
    const created = await mint();
    await fixtures.db.ownerInvite.update({
      where: { id: created.id },
      data: { redeemedAt: new Date(), redeemedById: admin.userId },
    });
    await agent()
      .delete(`${path}/${created.id}`)
      .set('Cookie', admin.cookie)
      .expect(409);
  });
  it('records platform-scoped invite creation/revocation without storing capabilities', async () => {
    const invite = await mint({ note: 'n'.repeat(300) });
    await agent()
      .delete(`${path}/${invite.id}`)
      .set('Cookie', admin.cookie)
      .expect(204);
    const entries = await fixtures.db.activityLog.findMany({
      where: { entityId: invite.id },
      orderBy: { seq: 'asc' },
    });
    expect(entries.map((e) => e.action)).toEqual([
      'OWNER_INVITE_CREATED',
      'OWNER_INVITE_REVOKED',
    ]);
    for (const entry of entries) {
      expect(entry).toMatchObject({
        tenantId: null,
        actorRole: 'PLATFORM_ADMIN',
        actorId: admin.userId,
      });
      expect(
        JSON.stringify({
          before: entry.before,
          after: entry.after,
          metadata: entry.metadata,
        }),
      ).not.toContain(invite.token);
    }
    const record = jest
      .spyOn(app.get(ActivityLogService), 'record')
      .mockRejectedValueOnce(new Error('audit unavailable'));
    try {
      const before = await fixtures.db.ownerInvite.count({
        where: { createdById: admin.userId },
      });
      await agent().post(path).set('Cookie', admin.cookie).send({}).expect(500);
      expect(
        await fixtures.db.ownerInvite.count({
          where: { createdById: admin.userId },
        }),
      ).toBe(before);
    } finally {
      record.mockRestore();
    }
  });
});
