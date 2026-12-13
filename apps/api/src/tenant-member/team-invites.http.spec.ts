import type { Server } from 'node:http';
import type {
  CreateTeamInviteResponse,
  ListTeamInvitesResponse,
  PreviewTeamInviteResponse,
} from '@workspace/shared';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
const inviteBody = (r: request.Response): CreateTeamInviteResponse =>
  r.body as CreateTeamInviteResponse;
const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Team invites HTTP', () => {
  let app: INestApplication;
  let f: HttpFixtures;
  let owner: HttpTestSession;
  let invitee: HttpTestSession;
  let staff: HttpTestSession;
  let foreign: HttpTestSession;
  let tenantId: string;
  let venueId: string;
  beforeAll(async () => {
    app = await createHttpTestApp();
    f = new HttpFixtures();
    [owner, invitee, staff, foreign] = await Promise.all([
      f.signUp(app),
      f.signUp(app),
      f.signUp(app),
      f.signUp(app),
    ]);
    tenantId = (await f.createTenant('ACTIVE')).id;
    await f.addMember(owner.userId, tenantId, 'OWNER');
    await f.addMember(
      foreign.userId,
      (await f.createTenant('ACTIVE')).id,
      'OWNER',
    );
  });
  beforeEach(async () => {
    venueId = (await f.createVenue(tenantId, { status: 'ACTIVE' })).id;
    await f.addMember(staff.userId, tenantId, 'STAFF', venueId);
  });
  afterAll(() => teardownHttpSuite(app, f));
  const create = (actor = owner, email = invitee.email) =>
    request(app.getHttpServer() as Server)
      .post(`/v1/venues/${venueId}/team/invites`)
      .set('Cookie', actor.cookie)
      .send({ email, role: 'STAFF' });
  const accept = (token: string, actor = invitee) =>
    request(app.getHttpServer() as Server)
      .post('/v1/team-invites/accept')
      .set('Cookie', actor.cookie)
      .send({ token, tenantId: 'spoof', role: 'OWNER' });
  it('owner creates hash-only invite and list never exposes tokens', async () => {
    const r = await create().expect(201);
    const row = await f.db.teamInvite.findUniqueOrThrow({
      where: { id: inviteBody(r).invite.id },
    });
    expect(row.tokenHash).not.toBe(inviteBody(r).token);
    expect(row.tokenHash).toHaveLength(64);
    const list = await request(app.getHttpServer() as Server)
      .get(`/v1/venues/${venueId}/team/invites`)
      .set('Cookie', owner.cookie)
      .expect(200);
    expect(
      (list.body as ListTeamInvitesResponse).invites[0],
    ).not.toHaveProperty('tokenHash');
    expect(
      (list.body as ListTeamInvitesResponse).invites[0],
    ).not.toHaveProperty('token');
  });
  it('staff and other tenant cannot create', async () => {
    await create(staff).expect(403);
    await create(foreign).expect(403);
  });
  it('two creates leave one open invite and invalidate the replaced link', async () => {
    const results = await Promise.all([create(), create()]);
    expect(results.map((r) => r.status)).toEqual([201, 201]);
    expect(
      await f.db.teamInvite.count({
        where: { venueId, acceptedAt: null, revokedAt: null },
      }),
    ).toBe(1);
  });
  it('matches signed-in email and uses only stored venue and role', async () => {
    const r = await create().expect(201);
    await accept(inviteBody(r).token, foreign).expect(403);
    await accept(inviteBody(r).token).expect(201);
    const member = await f.db.tenantMember.findFirstOrThrow({
      where: { tenantId, venueId, userId: invitee.userId, isActive: true },
    });
    expect(member.role).toBe('STAFF');
    await accept(inviteBody(r).token).expect(409);
  });
  it('reactivates inactive applicable membership', async () => {
    const inactive = await f.addMember(
      invitee.userId,
      tenantId,
      'STAFF',
      venueId,
      false,
    );
    const r = await create().expect(201);
    await accept(inviteBody(r).token).expect(201);
    expect(
      (
        await f.db.tenantMember.findUniqueOrThrow({
          where: { id: inactive.id },
        })
      ).isActive,
    ).toBe(true);
  });
  it('another venue staff can accept, but applicable members cannot be invited', async () => {
    await create(owner, staff.email).expect(409);
    await create(owner, owner.email).expect(409);
    const other = await f.createVenue(tenantId);
    await f.addMember(invitee.userId, tenantId, 'STAFF', other.id);
    const r = await create().expect(201);
    await accept(inviteBody(r).token).expect(201);
  });
  it.each(['expired', 'revoked', 'closed', 'inviter removed'])(
    'refuses acceptance when %s',
    async (state) => {
      const r = await create().expect(201);
      if (state === 'expired')
        await f.db.teamInvite.update({
          where: { id: inviteBody(r).invite.id },
          data: { expiresAt: new Date(0) },
        });
      if (state === 'revoked')
        await f.db.teamInvite.update({
          where: { id: inviteBody(r).invite.id },
          data: { revokedAt: new Date() },
        });
      if (state === 'closed')
        await f.db.venue.update({
          where: { id: venueId },
          data: { status: 'INACTIVE' },
        });
      if (state === 'inviter removed')
        await f.db.tenantMember.updateMany({
          where: { userId: owner.userId, tenantId },
          data: { isActive: false },
        });
      await accept(inviteBody(r).token).expect(409);
      if (state === 'inviter removed')
        await f.db.tenantMember.updateMany({
          where: { userId: owner.userId, tenantId },
          data: { isActive: true },
        });
    },
  );
  it('closed venue refuses create and resend', async () => {
    const r = await create().expect(201);
    await f.db.venue.update({
      where: { id: venueId },
      data: { status: 'INACTIVE' },
    });
    await create().expect(409);
    await request(app.getHttpServer() as Server)
      .post(
        `/v1/venues/${venueId}/team/invites/${inviteBody(r).invite.id}/resend`,
      )
      .set('Cookie', owner.cookie)
      .expect(409);
  });
  it('direct tenant-member creation is owner forbidden but platform-admin allowed', async () => {
    const path = '/v1/tenant-member/create';
    await request(app.getHttpServer() as Server)
      .post(path)
      .set('Cookie', owner.cookie)
      .set('X-Tenant-Id', tenantId)
      .send({ email: invitee.email, role: 'STAFF', venueId })
      .expect(403);
    const admin = await f.signUp(app);
    await f.makePlatformAdmin(admin.userId);
    await request(app.getHttpServer() as Server)
      .post(path)
      .set('Cookie', admin.cookie)
      .set('X-Tenant-Id', tenantId)
      .send({ email: invitee.email, role: 'STAFF', venueId })
      .expect(201);
  });
  it('concurrent accept creates one membership and one accepted effect', async () => {
    const r = await create().expect(201);
    const results = await Promise.all([
      accept(inviteBody(r).token),
      accept(inviteBody(r).token),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(
      await f.db.tenantMember.count({
        where: { tenantId, venueId, userId: invitee.userId, isActive: true },
      }),
    ).toBe(1);
  });
  it('resend revokes the previous token and revoke blocks the new token', async () => {
    const first = await create().expect(201);
    const second = await request(app.getHttpServer() as Server)
      .post(
        `/v1/venues/${venueId}/team/invites/${inviteBody(first).invite.id}/resend`,
      )
      .set('Cookie', owner.cookie)
      .expect(201);
    await accept(inviteBody(first).token).expect(409);
    await request(app.getHttpServer() as Server)
      .delete(
        `/v1/venues/${venueId}/team/invites/${inviteBody(second).invite.id}`,
      )
      .set('Cookie', owner.cookie)
      .expect(204);
    await accept(inviteBody(second).token).expect(409);
    const preview = await request(app.getHttpServer() as Server)
      .post('/v1/team-invites/preview')
      .send({ token: inviteBody(second).token })
      .expect(201);
    expect((preview.body as PreviewTeamInviteResponse).status).toBe('REVOKED');
  });
  it('old direct-add route is gone', async () => {
    await request(app.getHttpServer() as Server)
      .post(`/v1/venues/${venueId}/team`)
      .set('Cookie', owner.cookie)
      .send({ email: invitee.email })
      .expect(404);
  });
});
