import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { config as loadEnv } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';
import { findEnvFile } from '../make-admin/make-admin.logic';
import { assertLocalSeedDatabase } from './seed.logic';
import { seedDemoVenues } from './seed.repository';
import { seedBaselineDashboardDay } from './seed-dashboard.repository';

async function main(): Promise<void> {
  const envPath = findEnvFile(
    ['.env', 'apps/api/.env', join(__dirname, '../../../.env')],
    existsSync,
  );
  if (envPath) loadEnv({ path: envPath });
  // Guard before constructing a client. Never use the pooled/remote URL.
  const connectionString = assertLocalSeedDatabase(process.env);
  const db = new PrismaClient({ adapter: new PrismaPg(connectionString) });
  try {
    const result = await seedDemoVenues(db);
    console.log(
      `${result.tenantCreated ? 'Created' : 'Reused'} demo tenant ${result.tenantId}`,
    );
    for (const venue of result.venues)
      console.log(
        `${venue.created ? 'Created' : 'Reused'} /venues/${venue.slug}: ${venue.courtCount} courts (${venue.courtsCreated} new), bookingReady=${String(venue.bookingReady)}`,
      );
    console.log(
      'Existing venues/courts are preserved; dashboard sample reservations with SEED-DASH- are refreshed. No users or memberships are created. QR images are placeholders.',
    );
    const dashboard = await seedBaselineDashboardDay(
      db,
      process.env.SEED_DEMO_PLAYER_EMAIL,
    );
    if (dashboard.kind === 'SKIPPED')
      console.log(`Skipped dashboard sample: ${dashboard.reason}`);
    else
      console.log(
        `Seeded dashboard sample for ${dashboard.date}: ${dashboard.references.join(', ')}`,
      );
  } finally {
    await db.$disconnect();
  }
}
void main().catch((error: unknown) => {
  // Safety messages are fixed/known. Do not echo connection strings or driver errors.
  console.error(
    error instanceof Error &&
      /^(Refusing|DATABASE_URL|Development seed)/.test(error.message)
      ? error.message
      : 'Development seed failed; check the local database and existing demo slugs.',
  );
  process.exitCode = 1;
});
