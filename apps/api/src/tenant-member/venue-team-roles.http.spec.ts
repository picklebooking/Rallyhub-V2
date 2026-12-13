import type { Server } from 'node:http';
import type { VenueTeamMember } from '@workspace/shared';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Venue team roles HTTP', () => {
  let app: INestApplication;
  let f: HttpFixtures;
  let owner: HttpTestSession;
  let person: HttpTestSession;
  let tenantId: string;
  let venueId: string;
  let otherVenueId: string;
  let ownerMemberId: string;
  let memberId: string;
  beforeAll(async () => {
    app = await createHttpTestApp();
    f = new HttpFixtures();
    owner = await f.signUp(app);
    person = await f.signUp(app);
  });
  beforeEach(async () => {
    tenantId = (await f.createTenant('ACTIVE')).id;
    venueId = (await f.createVenue(tenantId)).id;
    otherVenueId = (await f.createVenue(tenantId)).id;
    ownerMemberId = (await f.addMember(owner.userId, tenantId, 'OWNER')).id;
    memberId = (await f.addMember(person.userId, tenantId, 'STAFF', venueId))
      .id;
    await f.addMember(person.userId, tenantId, 'STAFF', otherVenueId);
  });
  afterAll(() => teardownHttpSuite(app, f));
  const patch = (id: string, role: 'OWNER' | 'STAFF', actor = owner) =>
    request(app.getHttpServer() as Server)
      .patch(`/v1/venues/${venueId}/team/${id}`)
      .set('Cookie', actor.cookie)
      .send({ role });
  it('promote, demote, promote reuses rows and leaves no extra venue access', async () => {
    const first = await patch(memberId, 'OWNER').expect(200);
    expect(
      await f.db.tenantMember.count({
        where: {
          tenantId,
          userId: person.userId,
          isActive: true,
          venueId: { not: null },
        },
      }),
    ).toBe(0);
    const second = await patch(
      (first.body as VenueTeamMember).id,
      'STAFF',
    ).expect(200);
    expect((second.body as VenueTeamMember).id).toBe(memberId);
    expect(
      await f.db.tenantMember.count({
        where: { tenantId, userId: person.userId, isActive: true },
      }),
    ).toBe(1);
    const third = await patch(memberId, 'OWNER').expect(200);
    expect((third.body as VenueTeamMember).id).toBe(
      (first.body as VenueTeamMember).id,
    );
  });
  it('demotion reuses an already active venue row without a unique collision', async () => {
    const currentOwner = await f.addMember(person.userId, tenantId, 'OWNER');
    const result = await patch(currentOwner.id, 'STAFF').expect(200);
    expect((result.body as VenueTeamMember).id).toBe(memberId);
    expect(
      await f.db.tenantMember.count({
        where: { tenantId, userId: person.userId, isActive: true },
      }),
    ).toBe(1);
  });
  it('last owner cannot be demoted', async () => {
    await patch(ownerMemberId, 'STAFF').expect(409);
  });
  it('two owners demoting one another leave an owner', async () => {
    const promoted = await patch(memberId, 'OWNER').expect(200);
    const results = await Promise.all([
      patch((promoted.body as VenueTeamMember).id, 'STAFF'),
      patch(ownerMemberId, 'STAFF', person),
    ]);
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(
      await f.db.tenantMember.count({
        where: { tenantId, role: 'OWNER', venueId: null, isActive: true },
      }),
    ).toBe(1);
  });
  it('staff cannot change roles, and foreign membership ids are hidden', async () => {
    await patch(ownerMemberId, 'STAFF', person).expect(403);
    const t = await f.createTenant();
    const foreignId = (await f.addMember(person.userId, t.id, 'OWNER')).id;
    await patch(foreignId, 'STAFF').expect(404);
  });
  it('legacy tenant-wide staff are read only', async () => {
    const legacy = await f.signUp(app);
    const row = await f.addMember(legacy.userId, tenantId, 'STAFF');
    await patch(row.id, 'OWNER').expect(409);
  });
  it('owners cannot bypass reconciliation through generic PATCH', async () => {
    await request(app.getHttpServer() as Server)
      .patch(`/v1/tenant-member/patch/${memberId}`)
      .set('Cookie', owner.cookie)
      .set('X-Tenant-Id', tenantId)
      .send({ role: 'OWNER', venueId: null })
      .expect(403);
  });
});
