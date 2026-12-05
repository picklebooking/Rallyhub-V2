import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type {
  ActivityLogFiltersResponse,
  ListActivityLogResponse,
} from '@workspace/shared';
import type { Server } from 'node:http';
import request from 'supertest';
import type { HttpTestSession } from '../test-support/auth-session';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';
import { ActivityLogExportSettings } from './activity-log-export-settings';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb(
  'Activity log with archived entries (requires TEST_DATABASE_URL)',
  () => {
    let app: INestApplication;
    let fixtures: HttpFixtures;
    let owner: HttpTestSession;
    let venueStaffA: HttpTestSession;
    let tenantId: string;
    let otherTenantId: string;
    let venueA: string;
    let venueB: string;
    const ghost = 'archive-only-actor-0000000000000001';

    const get = (path: string, session: HttpTestSession) =>
      request(app.getHttpServer() as Server)
        .get(`/v1/tenants/${tenantId}/activity-log${path}`)
        .set('Cookie', session.cookie);
    const summaries = (body: unknown) =>
      (body as ListActivityLogResponse).items.map((item) => item.summary);

    async function nextSeq(): Promise<bigint> {
      const [{ seq }] = await fixtures.db.$queryRaw<{ seq: bigint }[]>`
      SELECT nextval(pg_get_serial_sequence('"ActivityLog"', 'seq')) AS seq`;
      return BigInt(seq);
    }
    const base = {
      actorId: 'someone',
      actorName: 'Someone',
      actorRole: 'STAFF',
      action: 'PAYMENT_CONFIRMED',
      entityType: 'Reservation',
    };

    beforeAll(async () => {
      app = await createHttpTestApp();
      fixtures = new HttpFixtures();
      [owner, venueStaffA] = await Promise.all(
        ['ArchOwner', 'ArchStaffA'].map((name) =>
          fixtures.signUp(app, { name }),
        ),
      );
      tenantId = (await fixtures.createTenant('ACTIVE')).id;
      otherTenantId = (await fixtures.createTenant('ACTIVE')).id;
      venueA = (await fixtures.createVenue(tenantId)).id;
      venueB = (await fixtures.createVenue(tenantId)).id;
      await fixtures.addMember(owner.userId, tenantId, 'OWNER');
      await fixtures.addMember(venueStaffA.userId, tenantId, 'STAFF', venueA);

      // Archive rows get the lowest seqs, as a real archive would.
      const old = (minutes: number) =>
        new Date(Date.UTC(2020, 0, 1, 0, minutes));
      const archived = [
        { tenantId, venueId: venueA, summary: 'ARCH-A', createdAt: old(1) },
        { tenantId, venueId: venueB, summary: 'ARCH-B', createdAt: old(2) },
        { tenantId, venueId: null, summary: 'ARCH-T', createdAt: old(3) },
        {
          tenantId: otherTenantId,
          venueId: null,
          summary: 'ARCH-OTHER',
          createdAt: old(4),
        },
        {
          tenantId,
          venueId: venueA,
          summary: 'ARCH-GHOST',
          actorId: ghost,
          actorName: 'Ghost Actor',
          createdAt: old(5),
        },
      ];
      for (const entry of archived)
        await fixtures.db.activityLogArchive.create({
          data: { ...base, ...entry, seq: await nextSeq() },
        });
      await fixtures.db.activityLog.createMany({
        data: [
          { ...base, tenantId, venueId: venueA, summary: 'HOT-A' },
          { ...base, tenantId, venueId: venueB, summary: 'HOT-B' },
        ],
      });
    });
    afterAll(async () => {
      const where = { tenantId: { in: [tenantId, otherTenantId] } };
      await fixtures.db.activityLog.deleteMany({ where });
      await fixtures.db.activityLogArchive.deleteMany({ where });
      await teardownHttpSuite(app, fixtures);
    });

    it('hides archived entries unless asked', async () => {
      const res = await get('', owner).expect(200);
      expect(summaries(res.body)).toEqual(['HOT-B', 'HOT-A']);
      const off = await get('?includeArchived=false', owner).expect(200);
      expect(summaries(off.body)).toEqual(['HOT-B', 'HOT-A']);
    });

    it('returns archived entries after hot ones in strict seq order', async () => {
      const res = await get('?includeArchived=true', owner).expect(200);
      expect(summaries(res.body)).toEqual([
        'HOT-B',
        'HOT-A',
        'ARCH-GHOST',
        'ARCH-T',
        'ARCH-B',
        'ARCH-A',
      ]);
      const seqs = (res.body as ListActivityLogResponse).items.map((item) =>
        BigInt(item.seq),
      );
      expect(seqs).toEqual([...seqs].sort((a, b) => (a > b ? -1 : 1)));
    });

    it('pages across the hot and archive boundary without gaps or repeats', async () => {
      const seen: string[] = [];
      let cursor: string | null = null;
      for (let guard = 0; guard < 10; guard += 1) {
        const res = await get(
          `?includeArchived=true&limit=2${cursor ? `&cursor=${cursor}` : ''}`,
          owner,
        ).expect(200);
        const body = res.body as ListActivityLogResponse;
        seen.push(...body.items.map((item) => item.summary));
        cursor = body.nextCursor;
        if (!cursor) break;
      }
      expect(seen).toEqual([
        'HOT-B',
        'HOT-A',
        'ARCH-GHOST',
        'ARCH-T',
        'ARCH-B',
        'ARCH-A',
      ]);
    });

    it('applies filters to archived entries too', async () => {
      const res = await get(
        `?includeArchived=true&venueId=${venueB}`,
        owner,
      ).expect(200);
      expect(summaries(res.body)).toEqual(['HOT-B', 'ARCH-B']);
      const actor = await get(
        `?includeArchived=true&actorId=${ghost}`,
        owner,
      ).expect(200);
      expect(summaries(actor.body)).toEqual(['ARCH-GHOST']);
      const dated = await get(
        '?includeArchived=true&to=2020-01-01T00:02:30.000Z',
        owner,
      ).expect(200);
      expect(summaries(dated.body)).toEqual(['ARCH-B', 'ARCH-A']);
    });

    it('never shows a venue-scoped reader another venue, tenant-level or other-tenant archived rows', async () => {
      const res = await get('?includeArchived=true', venueStaffA).expect(200);
      expect(summaries(res.body)).toEqual(['HOT-A', 'ARCH-GHOST', 'ARCH-A']);
      const probe = await get(
        `?includeArchived=true&venueId=${venueB}`,
        venueStaffA,
      ).expect(200);
      expect(summaries(probe.body)).toEqual([]);
      const paged = await get(
        '?includeArchived=true&limit=1',
        venueStaffA,
      ).expect(200);
      expect(summaries(paged.body)).toEqual(['HOT-A']);
    });

    it('keeps archive-only people in the actor filter, still scoped', async () => {
      const owned = await request(app.getHttpServer() as Server)
        .get(`/v1/tenants/${tenantId}/activity-log/filters`)
        .set('Cookie', owner.cookie)
        .expect(200);
      const ids = (owned.body as ActivityLogFiltersResponse).actors.map(
        (actor) => actor.id,
      );
      expect(ids).toContain(ghost);
      const scoped = await request(app.getHttpServer() as Server)
        .get(`/v1/tenants/${tenantId}/activity-log/filters`)
        .set('Cookie', venueStaffA.cookie)
        .expect(200);
      expect(
        (scoped.body as ActivityLogFiltersResponse).venues.map((v) => v.id),
      ).toEqual([venueA]);
    });

    describe('CSV export', () => {
      it('honours the flag', async () => {
        const without = await get('/export', owner).expect(200);
        expect(without.text).not.toContain('ARCH-');
        const withArchived = await get(
          '/export?includeArchived=true',
          owner,
        ).expect(200);
        for (const label of ['HOT-A', 'ARCH-A', 'ARCH-T', 'ARCH-GHOST'])
          expect(withArchived.text).toContain(label);
        expect(withArchived.text).not.toContain('ARCH-OTHER');
      });

      it('caps across both tables, keeping the newest, and reports truncation', async () => {
        const spy = jest
          .spyOn(app.get(ActivityLogExportSettings), 'limit', 'get')
          .mockReturnValue(3);
        try {
          // Earlier exports in this file logged their own (SYSTEM) rows.
          const res = await get(
            '/export?includeArchived=true&category=PAYMENTS',
            owner,
          ).expect(200);
          expect(res.headers['x-truncated']).toBe('true');
          expect(res.text).toContain('HOT-B');
          expect(res.text).toContain('HOT-A');
          expect(res.text).toContain('ARCH-GHOST');
          expect(res.text).not.toContain('ARCH-T');
          expect(res.text.trim().split('\r\n').length - 1).toBe(3);
        } finally {
          spy.mockRestore();
        }
      });

      it('scopes a venue-limited export of archived rows', async () => {
        const res = await get(
          '/export?includeArchived=true',
          venueStaffA,
        ).expect(200);
        expect(res.text).toContain('ARCH-A');
        expect(res.text).not.toContain('ARCH-B');
        expect(res.text).not.toContain('ARCH-T');
      });
    });
  },
);
