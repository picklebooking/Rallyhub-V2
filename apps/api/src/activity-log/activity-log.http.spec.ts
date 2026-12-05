import type { INestApplication } from '@nestjs/common';
import type {
  ActivityLogFiltersResponse,
  ListActivityLogResponse,
} from '@workspace/shared';
import { jest } from '@jest/globals';
import type { Server } from 'node:http';
import request from 'supertest';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { ActivityLogExportSettings } from './activity-log-export-settings';
import { createHttpTestApp } from '../test-support/http-app';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb('Activity log HTTP (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let owner: HttpTestSession;
  let tenantStaff: HttpTestSession;
  let venueStaffA: HttpTestSession;
  let outsider: HttpTestSession;
  let platformAdmin: HttpTestSession;
  let tenantId: string;
  let otherTenantId: string;
  let venueA: string;
  let venueB: string;
  const ana = '11111111-1111-4111-8111-111111111111';
  const ben = '22222222-2222-4222-8222-222222222222';

  const get = (path: string, session?: HttpTestSession) => {
    const req = request(app.getHttpServer() as Server).get(
      `/v1/tenants/${tenantId}/activity-log${path}`,
    );
    return session ? req.set('Cookie', session.cookie) : req;
  };
  const row = (
    over: Partial<{
      tenantId: string;
      venueId: string | null;
      actorId: string;
      actorName: string;
      action: string;
      summary: string;
      createdAt: Date;
    }>,
  ) => ({
    tenantId,
    venueId: null,
    actorId: ana,
    actorName: 'Ana',
    actorRole: 'STAFF',
    action: 'PAYMENT_CONFIRMED',
    entityType: 'Reservation',
    summary: 'row',
    ...over,
  });

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    [owner, tenantStaff, venueStaffA, outsider, platformAdmin] =
      await Promise.all(
        ['Owner', 'TenantStaff', 'VenueStaffA', 'Outsider', 'Admin'].map(
          (name) => fixtures.signUp(app, { name }),
        ),
      );
    await fixtures.makePlatformAdmin(platformAdmin.userId);
    const tenant = await fixtures.createTenant('ACTIVE');
    const other = await fixtures.createTenant('ACTIVE');
    tenantId = tenant.id;
    otherTenantId = other.id;
    venueA = (await fixtures.createVenue(tenantId)).id;
    venueB = (await fixtures.createVenue(tenantId)).id;
    await fixtures.addMember(owner.userId, tenantId, 'OWNER');
    await fixtures.addMember(tenantStaff.userId, tenantId, 'STAFF');
    await fixtures.addMember(venueStaffA.userId, tenantId, 'STAFF', venueA);
    const t = (minutes: number) => new Date(Date.UTC(2026, 0, 1, 0, minutes));
    await fixtures.db.activityLog.createMany({
      data: [
        row({ venueId: venueA, summary: 'A1', createdAt: t(1) }),
        row({
          venueId: venueA,
          actorId: ben,
          actorName: 'Ben',
          action: 'COURT_CREATED',
          summary: 'A2',
          createdAt: t(2),
        }),
        row({ venueId: venueB, summary: 'B1', createdAt: t(3) }),
        row({
          action: 'TEAM_MEMBER_ADDED',
          summary: 'T1 tenant-level',
          createdAt: t(4),
        }),
        row({
          venueId: venueA,
          summary: 'A3',
          createdAt: t(5),
        }),
        row({ tenantId: otherTenantId, summary: 'OTHER', createdAt: t(6) }),
      ],
    });
  });
  afterAll(async () => {
    await fixtures.db.activityLog.deleteMany({
      where: { tenantId: { in: [tenantId, otherTenantId] } },
    });
    await teardownHttpSuite(app, fixtures);
  });

  const summaries = (body: unknown) =>
    (body as ListActivityLogResponse).items.map((i) => i.summary);

  it('includes the display label and category for each entry', async () => {
    const res = await get('?action=COURT_CREATED', owner).expect(200);
    const [entry] = (res.body as ListActivityLogResponse).items;
    expect(entry.actionLabel).toBe('Court created');
    expect(entry.category).toBe('VENUE');
  });

  it('requires a session and tenant access', async () => {
    await get('').expect(401);
    await get('', outsider).expect(403);
  });

  it('owner, tenant-wide staff and platform admin see the whole tenant, newest first', async () => {
    for (const who of [owner, tenantStaff, platformAdmin]) {
      const res = await get('', who).expect(200);
      expect(summaries(res.body)).toEqual([
        'A3',
        'T1 tenant-level',
        'B1',
        'A2',
        'A1',
      ]);
    }
  });

  it('venue-scoped staff see only their venue and never tenant-level rows', async () => {
    const res = await get('', venueStaffA).expect(200);
    expect(summaries(res.body)).toEqual(['A3', 'A2', 'A1']);
  });

  it('a venueId filter outside the reader scope returns nothing and never widens', async () => {
    const other = await get(`?venueId=${venueB}`, venueStaffA).expect(200);
    expect(summaries(other.body)).toEqual([]);
    const own = await get(`?venueId=${venueA}`, venueStaffA).expect(200);
    expect(summaries(own.body)).toEqual(['A3', 'A2', 'A1']);
  });

  it('paginates by seq cursor', async () => {
    const first = await get('?limit=2', owner).expect(200);
    const firstBody = first.body as ListActivityLogResponse;
    expect(summaries(firstBody)).toEqual(['A3', 'T1 tenant-level']);
    expect(firstBody.nextCursor).toBe(firstBody.items[1].seq);
    const second = await get(`?limit=2&cursor=${firstBody.nextCursor}`, owner);
    const secondBody = second.body as ListActivityLogResponse;
    expect(summaries(secondBody)).toEqual(['B1', 'A2']);
    const third = await get(`?limit=2&cursor=${secondBody.nextCursor}`, owner);
    const thirdBody = third.body as ListActivityLogResponse;
    expect(summaries(thirdBody)).toEqual(['A1']);
    expect(thirdBody.nextCursor).toBeNull();
  });

  it('returns an empty page for a tenant with no entries', async () => {
    const empty = await fixtures.createTenant('ACTIVE');
    await fixtures.addMember(owner.userId, empty.id, 'OWNER');
    const res = await request(app.getHttpServer() as Server)
      .get(`/v1/tenants/${empty.id}/activity-log`)
      .set('Cookie', owner.cookie)
      .expect(200);
    expect(res.body).toEqual({ items: [], nextCursor: null });
  });

  it('filters by actor, category, action and date range', async () => {
    expect(
      summaries((await get(`?actorId=${ben}`, owner).expect(200)).body),
    ).toEqual(['A2']);
    expect(
      summaries((await get('?category=TEAM', owner).expect(200)).body),
    ).toEqual(['T1 tenant-level']);
    expect(
      summaries((await get('?action=COURT_CREATED', owner).expect(200)).body),
    ).toEqual(['A2']);
    const range = '?from=2026-01-01T00:02:00.000Z&to=2026-01-01T00:03:00.000Z';
    expect(summaries((await get(range, owner).expect(200)).body)).toEqual([
      'B1',
      'A2',
    ]);
  });

  it('filters by a real signed-up user id (not a UUID)', async () => {
    await fixtures.db.activityLog.create({
      data: {
        ...row({ venueId: venueA, summary: 'by real user' }),
        actorId: venueStaffA.userId,
        actorName: 'VenueStaffA',
      },
    });
    const res = await get(`?actorId=${venueStaffA.userId}`, owner).expect(200);
    expect(summaries(res.body)).toEqual(['by real user']);
  });

  it('rejects malformed filters', async () => {
    await get('?venueId=nope', owner).expect(400);
    await get('?action=NOT_AN_ACTION', owner).expect(400);
    await get('?limit=1000', owner).expect(400);
    await get('?cursor=abc', owner).expect(400);
  });

  it('filters lists only in-scope venues and actors', async () => {
    const ownerRes = await get('/filters', owner).expect(200);
    const all = ownerRes.body as ActivityLogFiltersResponse;
    expect(all.venues.map((v) => v.id).sort()).toEqual([venueA, venueB].sort());
    expect(all.actors.map((a) => a.id).sort()).toEqual(
      [ana, ben, venueStaffA.userId].sort(),
    );
    const scoped = (await get('/filters', venueStaffA).expect(200))
      .body as ActivityLogFiltersResponse;
    expect(scoped.venues.map((v) => v.id)).toEqual([venueA]);
    expect(scoped.actors.map((a) => a.id).sort()).toEqual(
      [ana, ben, venueStaffA.userId].sort(),
    );
    await get('/filters', outsider).expect(403);
  });

  describe('CSV export', () => {
    const exportCount = (id: string) =>
      fixtures.db.activityLog.count({
        where: { tenantId: id, action: 'ACTIVITY_LOG_EXPORTED' },
      });

    it('scopes rows, sets headers and logs exactly one export entry', async () => {
      const before = await exportCount(tenantId);
      const res = await get('/export', venueStaffA).expect(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.headers['content-disposition']).toContain('activity-log-');
      expect(res.headers['x-truncated']).toBeUndefined();
      const text = res.text;
      expect(text).toContain('A1');
      expect(text).toContain('A3');
      expect(text).not.toContain('B1');
      expect(text).not.toContain('T1 tenant-level');
      expect(await exportCount(tenantId)).toBe(before + 1);
      const logged = await fixtures.db.activityLog.findFirstOrThrow({
        where: { tenantId, action: 'ACTIVITY_LOG_EXPORTED' },
        orderBy: { seq: 'desc' },
      });
      expect(logged.actorId).toBe(venueStaffA.userId);
      expect(logged.actorRole).toBe('STAFF');
    });

    it('denies without access and logs nothing', async () => {
      const before = await exportCount(tenantId);
      await get('/export', outsider).expect(403);
      await get('/export').expect(401);
      expect(await exportCount(tenantId)).toBe(before);
    });

    it('caps rows and signals truncation', async () => {
      const settings = app.get(ActivityLogExportSettings);
      const spy = jest.spyOn(settings, 'limit', 'get').mockReturnValue(2);
      try {
        const res = await get('/export?category=PAYMENTS', owner).expect(200);
        expect(res.headers['x-truncated']).toBe('true');
        const dataRows = res.text.trim().split('\r\n').length - 1;
        expect(dataRows).toBe(2);
      } finally {
        spy.mockRestore();
      }
    });

    it('neutralises spreadsheet formulas from stored text', async () => {
      await fixtures.db.activityLog.create({
        data: {
          ...row({ venueId: venueA, summary: '=HYPERLINK("x")' }),
          actorName: '+evil',
        },
      });
      const res = await get('/export', owner).expect(200);
      expect(res.text).toContain("'+evil");
      expect(res.text).toContain(`"'=HYPERLINK(""x"")"`);
    });
  });

  describe('platform-level entries', () => {
    const entityType = `PlatformTest${Date.now()}`;
    beforeAll(async () => {
      await fixtures.db.activityLog.create({
        data: {
          ...row({ tenantId: undefined, summary: 'platform invite' }),
          tenantId: null,
          action: 'OWNER_INVITE_CREATED',
          entityType,
        },
      });
    });
    afterAll(() =>
      fixtures.db.activityLog.deleteMany({ where: { entityType } }),
    );
    const platform = (session?: HttpTestSession) => {
      const req = request(app.getHttpServer() as Server).get(
        `/v1/activity-log/platform?entityType=${entityType}`,
      );
      return session ? req.set('Cookie', session.cookie) : req;
    };

    it('lets platform admins read them', async () => {
      const res = await platform(platformAdmin).expect(200);
      expect(summaries(res.body)).toEqual(['platform invite']);
    });

    it('hides them from tenant users and anonymous callers', async () => {
      await platform().expect(401);
      await platform(owner).expect(403);
      await platform(outsider).expect(403);
      const res = await get(`?entityType=${entityType}`, owner).expect(200);
      expect(summaries(res.body)).toEqual([]);
    });
  });

  describe('scoped readers across venues', () => {
    let t3: string;
    let a3: string;
    let b3: string;
    const bOnly = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const tenantOnly = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    const aActor = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    let scopedStaff: HttpTestSession;
    const at = (path: string, session: HttpTestSession) =>
      request(app.getHttpServer() as Server)
        .get(`/v1/tenants/${t3}/activity-log${path}`)
        .set('Cookie', session.cookie);

    beforeAll(async () => {
      scopedStaff = await fixtures.signUp(app, { name: 'ScopedStaff' });
      t3 = (await fixtures.createTenant('ACTIVE')).id;
      a3 = (await fixtures.createVenue(t3)).id;
      b3 = (await fixtures.createVenue(t3)).id;
      await fixtures.addMember(owner.userId, t3, 'OWNER');
      await fixtures.addMember(scopedStaff.userId, t3, 'STAFF', a3);
      const base = { tenantId: t3, actorRole: 'STAFF', entityType: 'X' };
      await fixtures.db.activityLog.createMany({
        data: [
          {
            ...base,
            venueId: a3,
            actorId: aActor,
            actorName: 'A actor',
            action: 'COURT_CREATED',
            summary: 'a-row',
          },
          {
            ...base,
            venueId: b3,
            actorId: bOnly,
            actorName: 'B actor',
            action: 'COURT_CREATED',
            summary: 'b-row',
          },
          {
            ...base,
            venueId: null,
            actorId: tenantOnly,
            actorName: 'Tenant actor',
            action: 'TEAM_MEMBER_ADDED',
            summary: 'tenant-row',
          },
        ],
      });
    });
    afterAll(() =>
      fixtures.db.activityLog.deleteMany({ where: { tenantId: t3 } }),
    );

    it('options never reveal actors or venues outside the scope', async () => {
      const res = await at('/filters', scopedStaff).expect(200);
      const body = res.body as ActivityLogFiltersResponse;
      expect(body.actors.map((a) => a.id)).toEqual([aActor]);
      expect(body.venues.map((v) => v.id)).toEqual([a3]);
    });

    it('an owner cursor cannot page a scoped reader into other venues', async () => {
      const ownerPage = await at('?limit=1', owner).expect(200);
      const cursor = (ownerPage.body as ListActivityLogResponse).nextCursor;
      expect(cursor).not.toBeNull();
      const res = await at(`?cursor=${cursor}&limit=10`, scopedStaff).expect(
        200,
      );
      expect(summaries(res.body)).toEqual(['a-row']);
    });

    it('a scoped export with an out-of-scope venueId has no data rows', async () => {
      const res = await at(`/export?venueId=${b3}`, scopedStaff).expect(200);
      expect(res.text.trim().split('\r\n')).toHaveLength(1);
      expect(res.text).not.toContain('b-row');
    });
  });
});
