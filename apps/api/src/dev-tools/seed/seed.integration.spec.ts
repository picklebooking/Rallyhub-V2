import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';
import { getTestDatabaseUrl } from '../../test-support/http-app';
import { seedDemoVenues, DEMO_SEED } from './seed.repository';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeIfDb(
  'Development seed idempotency (requires TEST_DATABASE_URL)',
  () => {
    let db: PrismaClient;
    const suffix = randomUUID();
    const config = {
      ...DEMO_SEED,
      tenantName: `seed-test-${suffix}`,
      venues: DEMO_SEED.venues.map((v) => ({
        ...v,
        slug: `${v.slug}-${suffix}`,
      })),
    };
    let tenantId: string | undefined;
    beforeAll(() => {
      db = new PrismaClient({ adapter: new PrismaPg(getTestDatabaseUrl()) });
    });
    afterAll(async () => {
      try {
        if (tenantId) {
          await db.venue.deleteMany({ where: { tenantId } });
          await db.tenant.delete({ where: { id: tenantId } });
        }
      } finally {
        await db.$disconnect();
      }
    });
    it('re-running creates no duplicates and preserves existing rates and court changes', async () => {
      const first = await seedDemoVenues(db, config);
      tenantId = first.tenantId;
      expect(first.venues).toHaveLength(3);
      const venueId = first.venues[0].id;
      await db.venue.update({
        where: { id: venueId },
        data: { hourlyRate: '123.45', description: 'Keep my edits' },
      });
      const court = await db.court.findFirstOrThrow({ where: { venueId } });
      await db.court.update({
        where: { id: court.id },
        data: { status: 'INACTIVE' },
      });
      const second = await seedDemoVenues(db, config);
      expect(second.tenantId).toBe(first.tenantId);
      expect(second.venues.map((v) => v.id)).toEqual(
        first.venues.map((v) => v.id),
      );
      expect(await db.venue.count({ where: { tenantId } })).toBe(3);
      expect(await db.court.count({ where: { venue: { tenantId } } })).toBe(13);
      expect(
        (await db.venue.findUniqueOrThrow({ where: { id: venueId } }))
          .description,
      ).toBe('Keep my edits');
      expect(
        (
          await db.venue.findUniqueOrThrow({ where: { id: venueId } })
        ).hourlyRate!.toFixed(2),
      ).toBe('123.45');
      expect(
        (await db.court.findUniqueOrThrow({ where: { id: court.id } })).status,
      ).toBe('INACTIVE');
    });
  },
);
