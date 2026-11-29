import type { PrismaClient } from '../../generated/prisma/client';
import {
  DEFAULT_VENUE_BOOKING_SETTINGS,
  weeklyWindowsToRows,
} from '../../court-book/booking-rules';
import { seedId } from './seed.logic';

export type DemoSeedConfig = {
  tenantName: string;
  venues: {
    slug: string;
    name: string;
    city: string;
    courtCount: number;
    hourlyRate: string | null;
    eveningRate: string | null;
  }[];
};
export const DEMO_SEED: DemoSeedConfig = {
  tenantName: 'RallyHub Development Demo',
  venues: [
    {
      slug: 'the-baseline-club',
      name: 'The Baseline Club (Demo)',
      city: 'Cebu City',
      courtCount: 4,
      hourlyRate: '800.00',
      eveningRate: '1000.00',
    },
    {
      slug: 'north-court-house',
      name: 'North Court House (Demo)',
      city: 'Mandaue City',
      courtCount: 3,
      hourlyRate: '600.00',
      eveningRate: '800.00',
    },
    {
      slug: 'southside-pickleball',
      name: 'Southside Pickleball (Demo)',
      city: 'Talisay City',
      courtCount: 6,
      hourlyRate: null,
      eveningRate: null,
    },
  ],
};
export type DemoSeedResult = {
  tenantId: string;
  tenantCreated: boolean;
  venues: {
    id: string;
    slug: string;
    created: boolean;
    courtsCreated: number;
    courtCount: number;
    bookingReady: boolean;
  }[];
};

/** Creates missing demo records only. Reruns never reset operator edits. */
export async function seedDemoVenues(
  db: PrismaClient,
  config: DemoSeedConfig = DEMO_SEED,
): Promise<DemoSeedResult> {
  return db.$transaction(
    async (tx) => {
      const existingTenant = await tx.tenant.findFirst({
        where: { name: config.tenantName },
        orderBy: { createdAt: 'asc' },
      });
      const tenantId =
        existingTenant?.id ?? seedId(`tenant/${config.tenantName}`);
      const tenant = await tx.tenant.upsert({
        where: { id: tenantId },
        create: { id: tenantId, name: config.tenantName, status: 'ACTIVE' },
        update: {},
      });
      const venues: DemoSeedResult['venues'] = [];
      for (const spec of config.venues) {
        const previous = await tx.venue.findUnique({
          where: { slug: spec.slug },
        });
        if (previous && previous.tenantId !== tenant.id)
          throw new Error(
            `Demo slug ${spec.slug} belongs to another tenant; existing data was not changed`,
          );
        const id = seedId(`venue/${spec.slug}`);
        const venue = await tx.venue.upsert({
          where: { slug: spec.slug },
          update: {},
          create: {
            id,
            tenantId: tenant.id,
            slug: spec.slug,
            name: spec.name,
            city: spec.city,
            description: 'Development demo venue. Payment QR is a placeholder.',
            status: 'ACTIVE',
            hourlyRate: spec.hourlyRate,
            eveningRate: spec.eveningRate,
            paymentQrKey: `qr/${id}/dev-placeholder.png`,
          },
        });
        const { weeklyWindows, ...rules } = DEFAULT_VENUE_BOOKING_SETTINGS;
        await tx.venueBookingSettings.upsert({
          where: { venueId: venue.id },
          update: {},
          create: {
            venueId: venue.id,
            ...rules,
            openingHours: { create: weeklyWindowsToRows(weeklyWindows) },
          },
        });
        let courtsCreated = 0;
        for (let i = 1; i <= spec.courtCount; i++) {
          const name = `Court ${i}`;
          const existing = await tx.court.findFirst({
            where: { venueId: venue.id, name },
          });
          const court = await tx.court.upsert({
            where: {
              id: existing?.id ?? seedId(`venue/${spec.slug}/court/${i}`),
            },
            update: {},
            create: {
              id: seedId(`venue/${spec.slug}/court/${i}`),
              venueId: venue.id,
              name,
              status: i === spec.courtCount ? 'MAINTENANCE' : 'ACTIVE',
            },
          });
          if (court.venueId !== venue.id)
            throw new Error(
              'Demo court ID collision; existing data was not changed',
            );
          if (!existing) courtsCreated++;
        }
        venues.push({
          id: venue.id,
          slug: venue.slug,
          created: previous === null,
          courtsCreated,
          courtCount: await tx.court.count({ where: { venueId: venue.id } }),
          bookingReady:
            venue.hourlyRate !== null && venue.paymentQrKey !== null,
        });
      }
      return {
        tenantId: tenant.id,
        tenantCreated: existingTenant === null,
        venues,
      };
    },
    { maxWait: 5_000, timeout: 30_000 },
  );
}
