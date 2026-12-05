import type { INestApplication } from '@nestjs/common';
import type { VenueTeamResponse, VenueTeamMember } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

function response(body: unknown): VenueTeamResponse {
  return body as VenueTeamResponse;
}

describeIfDb('Venue team HTTP (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let tenantId: string;
  let venueId: string;
  let owner: HttpTestSession;
  let staff: HttpTestSession;
  let otherVenueStaff: HttpTestSession;
  let tenantWideStaff: HttpTestSession;
  let inactiveMember: HttpTestSession;
  let player: HttpTestSession;
  let ownerMemberId: string;
  let staffMemberId: string;
  let tenantWideStaffMemberId: string;
  let inactiveMemberId: string;
  let otherVenueId: string;

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    [owner, staff, otherVenueStaff, tenantWideStaff, player, inactiveMember] =
      await Promise.all([
        fixtures.signUp(app, { name: 'Team Owner' }),
        fixtures.signUp(app, { name: 'Venue Staff' }),
        fixtures.signUp(app, { name: 'Other Venue Staff' }),
        fixtures.signUp(app, { name: 'Tenant Wide Staff' }),
        fixtures.signUp(app, { name: 'Team Player' }),
        fixtures.signUp(app, { name: 'Inactive Staff' }),
      ]);
    tenantId = (await fixtures.createTenant('ACTIVE')).id;
    venueId = (await fixtures.createVenue(tenantId)).id;
    otherVenueId = (await fixtures.createVenue(tenantId)).id;
    ownerMemberId = (await fixtures.addMember(owner.userId, tenantId, 'OWNER'))
      .id;
    staffMemberId = (
      await fixtures.addMember(staff.userId, tenantId, 'STAFF', venueId)
    ).id;
    await fixtures.addMember(
      otherVenueStaff.userId,
      tenantId,
      'STAFF',
      otherVenueId,
    );
    tenantWideStaffMemberId = (
      await fixtures.addMember(tenantWideStaff.userId, tenantId, 'STAFF')
    ).id;
    inactiveMemberId = (
      await fixtures.addMember(
        inactiveMember.userId,
        tenantId,
        'STAFF',
        venueId,
        false,
      )
    ).id;
  });

  afterAll(() => teardownHttpSuite(app, fixtures));

  function endpoint(id = venueId) {
    return `/v1/venues/${id}/team`;
  }

  function get(cookie?: string) {
    const agent = request(app.getHttpServer() as Server).get(endpoint());
    return cookie ? agent.set('Cookie', cookie) : agent;
  }

  it('lets venue staff list only active tenant-wide and venue-scoped members', async () => {
    await get().expect(401);
    await get(player.cookie).expect(403);
    await get(otherVenueStaff.cookie).expect(403);
    const result = await get(staff.cookie).expect(200);
    const body = response(result.body);
    expect(body.canManage).toBe(false);
    expect(body.members).toEqual(
      expect.arrayContaining([
        {
          id: ownerMemberId,
          name: 'Team Owner',
          email: owner.email,
          imageUrl: null,
          role: 'OWNER',
          scope: 'TENANT',
          canRemove: false,
          isYou: false,
        },
        {
          id: staffMemberId,
          name: 'Venue Staff',
          email: staff.email,
          imageUrl: null,
          role: 'STAFF',
          scope: 'VENUE',
          canRemove: false,
          isYou: true,
        },
        {
          id: tenantWideStaffMemberId,
          name: 'Tenant Wide Staff',
          email: tenantWideStaff.email,
          imageUrl: null,
          role: 'STAFF',
          scope: 'TENANT',
          canRemove: false,
          isYou: false,
        },
      ]),
    );
    expect(body.members).toHaveLength(3);
  });

  it('allows only tenant owners to add existing users as venue staff', async () => {
    await request(app.getHttpServer() as Server)
      .post(endpoint())
      .set('Cookie', staff.cookie)
      .send({ email: player.email })
      .expect(403);
    await request(app.getHttpServer() as Server)
      .post(endpoint())
      .set('Cookie', tenantWideStaff.cookie)
      .send({ email: player.email })
      .expect(403);
    await request(app.getHttpServer() as Server)
      .post(endpoint())
      .set('Cookie', owner.cookie)
      .send({ email: 'missing-team-user@example.test' })
      .expect(404);
    const added = await request(app.getHttpServer() as Server)
      .post(endpoint())
      .set('Cookie', owner.cookie)
      .send({ email: player.email })
      .expect(201);
    const member = added.body as VenueTeamMember;
    expect(
      await fixtures.db.activityLog.findMany({
        where: { entityId: member.id },
      }),
    ).toMatchObject([
      {
        action: 'TEAM_MEMBER_ADDED',
        entityLabel: 'Team Player',
        after: { memberName: 'Team Player', memberEmail: player.email },
        venueId,
        actorId: owner.userId,
        actorRole: 'OWNER',
      },
    ]);
    expect(member).toMatchObject({
      name: 'Team Player',
      email: player.email,
      role: 'STAFF',
      scope: 'VENUE',
      canRemove: true,
      isYou: false,
    });
    await request(app.getHttpServer() as Server)
      .post(endpoint())
      .set('Cookie', owner.cookie)
      .send({ email: player.email })
      .expect(409);
    await request(app.getHttpServer() as Server)
      .post(endpoint())
      .set('Cookie', owner.cookie)
      .send({ email: owner.email })
      .expect(409);
    await request(app.getHttpServer() as Server)
      .post(endpoint())
      .set('Cookie', owner.cookie)
      .send({ email: tenantWideStaff.email })
      .expect(409);
    const reactivated = await request(app.getHttpServer() as Server)
      .post(endpoint())
      .set('Cookie', owner.cookie)
      .send({ email: inactiveMember.email })
      .expect(201);
    expect(reactivated.body).toMatchObject({
      id: inactiveMemberId,
      role: 'STAFF',
      scope: 'VENUE',
      canRemove: true,
      isYou: false,
    });
    const reactivatedRow = await fixtures.db.tenantMember.findUniqueOrThrow({
      where: { id: inactiveMemberId },
      select: { isActive: true },
    });
    expect(reactivatedRow.isActive).toBe(true);
    expect(
      await fixtures.db.activityLog.findMany({
        where: { entityId: inactiveMemberId },
      }),
    ).toMatchObject([
      { action: 'TEAM_MEMBER_REACTIVATED', venueId, actorId: owner.userId },
    ]);
  });

  it('allows tenant owners to deactivate venue-scoped staff only', async () => {
    await request(app.getHttpServer() as Server)
      .delete(`${endpoint()}/${staffMemberId}`)
      .set('Cookie', staff.cookie)
      .expect(403);
    await request(app.getHttpServer() as Server)
      .delete(`${endpoint()}/${staffMemberId}`)
      .set('Cookie', tenantWideStaff.cookie)
      .expect(403);
    await request(app.getHttpServer() as Server)
      .delete(`${endpoint()}/${ownerMemberId}`)
      .set('Cookie', owner.cookie)
      .expect(409);
    await request(app.getHttpServer() as Server)
      .delete(`${endpoint()}/${tenantWideStaffMemberId}`)
      .set('Cookie', owner.cookie)
      .expect(409);
    await request(app.getHttpServer() as Server)
      .delete(`${endpoint()}/${staffMemberId}`)
      .set('Cookie', owner.cookie)
      .expect(204);
    const inactive = await fixtures.db.tenantMember.findUniqueOrThrow({
      where: { id: staffMemberId },
      select: { isActive: true },
    });
    expect(inactive.isActive).toBe(false);
    expect(
      await fixtures.db.activityLog.findMany({
        where: { entityId: staffMemberId },
      }),
    ).toMatchObject([
      { action: 'TEAM_MEMBER_REMOVED', venueId, actorId: owner.userId },
    ]);
    const listed = response((await get(owner.cookie).expect(200)).body);
    expect(listed.canManage).toBe(true);
    const currentOwner = listed.members.find(
      (member) => member.id === ownerMemberId,
    );
    expect(currentOwner).toMatchObject({ canRemove: false, isYou: true });
    expect(listed.members.some((member) => member.id === staffMemberId)).toBe(
      false,
    );
  });
});
