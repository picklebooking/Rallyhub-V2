import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { ListVenueRequestsResponse } from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb('Venue requests API (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let admin: HttpTestSession;
  let tenantOwner: HttpTestSession;
  const email = `lead-${randomUUID()}@example.com`;
  const body = {
    venueName: '  Dink Yard  ',
    city: 'Cebu City',
    courtCount: 4,
    socialPage: 'facebook.com/dinkyard',
    contactName: 'Jo Cruz',
    email: email.toUpperCase(),
  };

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    admin = await fixtures.signUp(app);
    await fixtures.makePlatformAdmin(admin.userId);
    tenantOwner = await fixtures.signUp(app);
    const tenant = await fixtures.createTenant('ACTIVE');
    await fixtures.addMember(tenantOwner.userId, tenant.id, 'OWNER');
  });
  afterAll(async () => {
    await fixtures.db.venueRequest.deleteMany({ where: { email } });
    await teardownHttpSuite(app, fixtures);
  });

  const server = () => app.getHttpServer() as Server;
  const send = (payload: object) =>
    request(server()).post('/v1/venue-requests').send(payload);
  const stored = () => fixtures.db.venueRequest.findMany({ where: { email } });

  it('takes a request without an account, tidied up', async () => {
    await send(body).expect(204);
    expect(await stored()).toEqual([
      expect.objectContaining({ venueName: 'Dink Yard', handledAt: null }),
    ]);
  });

  it('rejects a bad email or court count', async () => {
    await send({ ...body, email: 'nope' }).expect(400);
    await send({ ...body, courtCount: 0 }).expect(400);
  });

  it('quietly drops bots and repeat senders', async () => {
    await send({ ...body, website: 'http://spam.example' }).expect(204);
    expect(await stored()).toHaveLength(1);
    for (let i = 0; i < 4; i++) await send(body).expect(204);
    expect(await stored()).toHaveLength(3);
  });

  it('holds the per-email cap when sends arrive together', async () => {
    await fixtures.db.venueRequest.deleteMany({ where: { email } });
    // Its own client address, so the rate limit doesn't answer first.
    await Promise.all(
      Array.from({ length: 5 }, () =>
        send(body).set('X-Forwarded-For', '203.0.113.7').expect(204),
      ),
    );
    expect(await stored()).toHaveLength(3);
  });

  it('lets only a platform admin read and handle requests', async () => {
    const [first] = await stored();
    const path = `/v1/admin/venue-requests/${first.id}`;
    await request(server()).get('/v1/admin/venue-requests').expect(401);
    await request(server())
      .get('/v1/admin/venue-requests')
      .set('Cookie', tenantOwner.cookie)
      .expect(403);
    await request(server())
      .patch(path)
      .set('Cookie', tenantOwner.cookie)
      .send({ handled: true })
      .expect(403);

    await request(server())
      .patch(path)
      .set('Cookie', admin.cookie)
      .send({ handled: true })
      .expect(204);
    const listed = await request(server())
      .get('/v1/admin/venue-requests')
      .set('Cookie', admin.cookie)
      .expect(200);
    const mine = (listed.body as ListVenueRequestsResponse).requests.find(
      (item) => item.id === first.id,
    );
    expect(mine?.handledAt).toEqual(expect.any(String));
    await request(server())
      .patch(`/v1/admin/venue-requests/${randomUUID()}`)
      .set('Cookie', admin.cookie)
      .send({ handled: true })
      .expect(404);
  });
});
