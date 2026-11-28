import type { INestApplication } from '@nestjs/common';
import type { ManagedVenuesResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb('Managed venues HTTP (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let tenantId: string;
  let venues: string[];
  let foreignVenue: string;
  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    tenantId = (await fixtures.createTenant('ACTIVE')).id;
    venues = [
      (await fixtures.createVenue(tenantId)).id,
      (await fixtures.createVenue(tenantId)).id,
    ];
    const other = await fixtures.createTenant('ACTIVE');
    foreignVenue = (await fixtures.createVenue(other.id)).id;
  });
  afterAll(() => teardownHttpSuite(app, fixtures));
  async function read(user: HttpTestSession): Promise<ManagedVenuesResponse> {
    const response = await request(app.getHttpServer() as Server)
      .get('/v1/me/managed-venues')
      .set('Cookie', user.cookie)
      .set('X-Venue-Id', foreignVenue)
      .expect(200);
    return response.body as ManagedVenuesResponse;
  }
  it.each(['OWNER', 'STAFF'] as const)(
    'returns all venues for tenant-wide %s and removes duplicate scope grants',
    async (role) => {
      const user = await fixtures.signUp(app);
      await fixtures.addMember(user.userId, tenantId, role);
      await fixtures.addMember(user.userId, tenantId, 'STAFF', venues[0]);
      const response = await read(user);
      expect(response.venues.map((v) => v.id).sort()).toEqual(
        [...venues].sort(),
      );
      for (const venue of response.venues)
        expect(venue).toMatchObject({ tenantId });
    },
  );
  it('returns only the scoped venue for a venue-scoped membership', async () => {
    const user = await fixtures.signUp(app);
    await fixtures.addMember(user.userId, tenantId, 'STAFF', venues[0]);
    expect((await read(user)).venues.map((v) => v.id)).toEqual([venues[0]]);
  });
  it('ignores inactive memberships', async () => {
    const user = await fixtures.signUp(app);
    await fixtures.addMember(user.userId, tenantId, 'STAFF', null, false);
    expect((await read(user)).venues).toEqual([]);
  });
  it('empty for a plain player', async () => {
    expect((await read(await fixtures.signUp(app))).venues).toEqual([]);
  });
  it('requires a session', async () => {
    await request(app.getHttpServer() as Server)
      .get('/v1/me/managed-venues')
      .expect(401);
  });
});
