import type { INestApplication } from '@nestjs/common';
import type {
  MyVenueReviewResponse,
  ReportedReviewsResponse,
  ReviewPromptsResponse,
  VenueReviewsResponse,
} from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import { createHttpTestApp } from '../test-support/http-app';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import type { HttpTestSession } from '../test-support/auth-session';
import { authorName } from './reviews.service';

it('shortens a name to first name and last initial', () => {
  expect(authorName(' Jo santos cruz ')).toBe('Jo C.');
  expect(authorName('Jo')).toBe('Jo');
});

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb('Venue reviews API (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let player: HttpTestSession;
  let stranger: HttpTestSession;
  let owner: HttpTestSession;
  let otherOwner: HttpTestSession;
  let admin: HttpTestSession;
  let unverified: HttpTestSession;
  let slug: string;
  let otherSlug: string;

  const venueWithTeam = async (user: HttpTestSession) => {
    const venue = await fixtures.createBookableCourt();
    await fixtures.addMember(user.userId, venue.tenantId, 'OWNER');
    const row = await fixtures.db.venue.findUniqueOrThrow({
      where: { id: venue.venueId },
      select: { slug: true },
    });
    return { ...venue, slug: row.slug };
  };

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    player = await fixtures.signUp(app, { name: 'Jo Cruz' });
    stranger = await fixtures.signUp(app);
    owner = await fixtures.signUp(app);
    otherOwner = await fixtures.signUp(app);
    admin = await fixtures.signUp(app);
    await fixtures.makePlatformAdmin(admin.userId);
    for (const user of [player, stranger, owner, otherOwner])
      await fixtures.verifyEmail(user.userId);
    unverified = await fixtures.signUp(app);
    const venue = await venueWithTeam(owner);
    slug = venue.slug;
    otherSlug = (await venueWithTeam(otherOwner)).slug;
    const start = new Date(Date.now() - 48 * 3_600_000);
    await fixtures.seedReservation({
      userId: player.userId,
      venueId: venue.venueId,
      courtId: venue.courtId,
      status: 'CONFIRMED',
      start,
      end: new Date(+start + 3_600_000),
    });
    // The owner has played here too, and still may not rate their own venue.
    await fixtures.seedReservation({
      userId: owner.userId,
      venueId: venue.venueId,
      courtId: venue.courtId,
      status: 'CONFIRMED',
      start: new Date(+start + 7_200_000),
      end: new Date(+start + 10_800_000),
    });
  });
  afterAll(async () => teardownHttpSuite(app, fixtures));

  const server = () => app.getHttpServer() as Server;
  const as = (user: HttpTestSession) => ({
    post: (path: string, body: object) =>
      request(server())
        .post(path)
        .set('Cookie', user.cookie)
        .set('Origin', 'http://localhost:3000')
        .send(body),
    get: (path: string) =>
      request(server()).get(path).set('Cookie', user.cookie),
    put: (path: string, body: object) =>
      request(server())
        .put(path)
        .set('Cookie', user.cookie)
        .set('Origin', 'http://localhost:3000')
        .send(body),
    delete: (path: string) =>
      request(server()).delete(path).set('Cookie', user.cookie),
  });
  const base = () => `/v1/reviews/venues/${slug}`;
  const read = async () =>
    (await request(server()).get(base()).expect(200))
      .body as VenueReviewsResponse;
  const good = { rating: 5, tags: ['GOOD_LIGHTING'], comment: ' Bright. ' };

  it('asks a player to review a venue they have played at', async () => {
    const res = await as(player).get('/v1/reviews/prompts').expect(200);
    expect((res.body as ReviewPromptsResponse).venues).toEqual([
      expect.objectContaining({ slug }),
    ]);
    const mine = await as(player).get(`${base()}/mine`).expect(200);
    expect(mine.body).toMatchObject({ blocked: null, review: null });
  });

  it('lets any verified account post, but not the team or the unverified', async () => {
    await request(server()).put(`${base()}/mine`).send(good).expect(401);
    await as(unverified).put(`${base()}/mine`, good).expect(403);
    await as(owner).put(`${base()}/mine`, good).expect(403);
    const blocked = async (user: HttpTestSession) =>
      (
        (await as(user).get(`${base()}/mine`).expect(200))
          .body as MyVenueReviewResponse
      ).blocked;
    expect(await blocked(owner)).toBe('TEAM');
    expect(await blocked(unverified)).toBe('UNVERIFIED');
    expect(await blocked(stranger)).toBe(null);
    await as(player)
      .put(`${base()}/mine`, { ...good, rating: 6 })
      .expect(400);
    await as(player)
      .put(`${base()}/mine`, { ...good, tags: ['NOPE'] })
      .expect(400);
  });

  it('keeps one review per player and shows it publicly', async () => {
    await as(player).put(`${base()}/mine`, good).expect(204);
    await as(player)
      .put(`${base()}/mine`, { ...good, rating: 4 })
      .expect(204);
    const list = await read();
    expect(list).toMatchObject({
      average: 4,
      count: 1,
      stars: [0, 0, 0, 1, 0],
      tags: [{ tag: 'GOOD_LIGHTING', count: 1 }],
    });
    expect(list.reviews).toEqual([
      expect.objectContaining({ author: 'Jo C.', comment: 'Bright.' }),
    ]);
    expect(JSON.stringify(list)).not.toContain(player.userId);
    const res = await as(player).get('/v1/reviews/prompts').expect(200);
    expect((res.body as ReviewPromptsResponse).venues).toEqual([]);
  });

  it("lets only that venue's owner reply", async () => {
    const [review] = (await read()).reviews;
    const path = `${base()}/${review.id}/reply`;
    await as(player).put(path, { reply: 'me' }).expect(403);
    await as(otherOwner).put(path, { reply: 'not mine' }).expect(403);
    // Another venue's owner going through their own venue still can't reach it.
    await as(otherOwner)
      .put(`/v1/reviews/venues/${otherSlug}/${review.id}/reply`, {
        reply: 'x',
      })
      .expect(404);
    await as(owner).put(path, { reply: 'Thanks Jo' }).expect(204);
    expect((await read()).reviews[0].reply).toBe('Thanks Jo');
  });

  it('marks who booked here', async () => {
    await as(stranger).put(`${base()}/mine`, good).expect(204);
    const list = await read();
    expect(
      Object.fromEntries(list.reviews.map((r) => [r.author, r.booked])),
    ).toEqual({ 'Jo C.': true, 'Harness U.': false });
  });

  it('takes reports to the platform admin, who may keep the review', async () => {
    const review = (await read()).reviews.find((r) => r.author === 'Jo C.')!;
    const path = `${base()}/${review.id}/report`;
    await as(unverified).post(path, { reason: 'FAKE' }).expect(403);
    await as(owner).post(path, { reason: 'NOPE' }).expect(400);
    await as(owner).post(path, { reason: 'FAKE' }).expect(204);
    await as(owner).post(path, { reason: 'ABUSIVE' }).expect(204);
    await as(owner).get('/v1/admin/reviews/reported').expect(403);
    const listed = async () =>
      (
        (await as(admin).get('/v1/admin/reviews/reported').expect(200))
          .body as ReportedReviewsResponse
      ).reviews.filter((r) => r.venueSlug === slug);
    expect(await listed()).toEqual([
      expect.objectContaining({
        id: review.id,
        reasons: [{ reason: 'ABUSIVE', count: 1 }],
      }),
    ]);
    await as(owner)
      .delete(`/v1/admin/reviews/${review.id}/reports`)
      .expect(403);
    await as(admin)
      .delete(`/v1/admin/reviews/${review.id}/reports`)
      .expect(204);
    expect(await listed()).toEqual([]);
    // The same account can't put it straight back.
    await as(owner).post(path, { reason: 'FAKE' }).expect(204);
    expect(await listed()).toEqual([]);
    // After the author changes it, it can be reported again.
    await as(player).put(`${base()}/mine`, good).expect(204);
    await as(owner).post(path, { reason: 'FAKE' }).expect(204);
    expect(await listed()).toHaveLength(1);
  });

  it('lets only a platform admin remove, and it stays removed', async () => {
    const review = (await read()).reviews.find((r) => r.author === 'Jo C.')!;
    await as(owner).delete(`${base()}/${review.id}`).expect(403);
    await as(owner).delete(`/v1/admin/reviews/${review.id}`).expect(403);
    await as(admin)
      .delete(`/v1/reviews/venues/${otherSlug}/${review.id}`)
      .expect(404);
    await as(admin).delete(`/v1/admin/reviews/${review.id}`).expect(204);
    expect((await read()).count).toBe(1);
    await as(player).put(`${base()}/mine`, good).expect(403);
    const mine = await as(player).get(`${base()}/mine`).expect(200);
    expect(mine.body).toMatchObject({ blocked: 'REMOVED', review: null });
  });
});
