import type { PrismaClient } from '../../generated/prisma/client';
import {
  localParts,
  toInstant,
  type LocalDate,
} from '../../court-book/booking-rules';

const SAMPLE_RESERVATION_PREFIX = 'SEED-DASH-';

type DashboardSampleResult =
  | { kind: 'SKIPPED'; reason: string }
  | { kind: 'SEEDED'; date: string; references: string[] };

function formatDate(date: LocalDate): string {
  return `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

/** Seeds review-only reservations on existing demo records; callers enforce local/dev DB guards. */
export async function seedBaselineDashboardDay(
  db: PrismaClient,
  playerEmailInput: string | undefined,
  now = new Date(),
): Promise<DashboardSampleResult> {
  const playerEmail = playerEmailInput?.trim();
  if (!playerEmail)
    return {
      kind: 'SKIPPED',
      reason:
        'SEED_DEMO_PLAYER_EMAIL is unset; dashboard sample reservations were not written.',
    };

  return db.$transaction(
    async (tx): Promise<DashboardSampleResult> => {
      const [venue, player] = await Promise.all([
        tx.venue.findUnique({
          where: { slug: 'the-baseline-club' },
          select: { id: true, timezone: true },
        }),
        tx.user.findUnique({
          where: { email: playerEmail },
          select: { id: true, email: true },
        }),
      ]);
      if (!venue)
        return {
          kind: 'SKIPPED',
          reason:
            'The Baseline Club is missing; dashboard sample reservations were not written.',
        };
      if (!player)
        return {
          kind: 'SKIPPED',
          reason: `No local user matches SEED_DEMO_PLAYER_EMAIL (${playerEmail}); dashboard sample reservations were not written.`,
        };

      const courts = await tx.court.findMany({
        where: { venueId: venue.id },
        select: { id: true, name: true, status: true },
        orderBy: { name: 'asc' },
      });
      if (courts.length < 2)
        return {
          kind: 'SKIPPED',
          reason:
            'The Baseline Club needs at least two existing courts; dashboard sample reservations were not written.',
        };

      const localNow = localParts(now, venue.timezone);
      const date: LocalDate = {
        year: localNow.year,
        month: localNow.month,
        day: localNow.day,
      };
      const dateString = formatDate(date);
      const localMinute = localNow.hour * 60 + localNow.minute;
      const pastMinute = Math.max(
        6 * 60,
        Math.min(21 * 60, Math.floor((localMinute - 120) / 60) * 60),
      );
      const futureMinute = Math.max(
        7 * 60,
        Math.min(22 * 60, Math.ceil((localMinute + 120) / 60) * 60),
      );
      const sampleCourts = [...courts].sort(
        (left, right) =>
          Number(right.status === 'ACTIVE') -
            Number(left.status === 'ACTIVE') ||
          left.name.localeCompare(right.name),
      );
      const slots = [
        {
          status: 'CONFIRMED' as const,
          court: sampleCourts[0],
          minute: pastMinute,
        },
        {
          status: 'PAYMENT_SUBMITTED' as const,
          court: sampleCourts[1],
          minute: futureMinute,
        },
        {
          status: 'AWAITING_PAYMENT' as const,
          court: sampleCourts[2] ?? sampleCourts[0],
          minute: Math.min(23 * 60, futureMinute + 60),
        },
      ];
      const references = slots.map(
        (_, index) =>
          `${SAMPLE_RESERVATION_PREFIX}${venue.id.slice(0, 8)}-${dateString.replaceAll('-', '')}-${index + 1}`,
      );

      const existing = await tx.reservation.findMany({
        where: {
          venueId: venue.id,
          reference: { startsWith: SAMPLE_RESERVATION_PREFIX },
        },
        select: { id: true },
      });
      const existingIds = existing.map((reservation) => reservation.id);
      if (existingIds.length) {
        await tx.courtSchedule.deleteMany({
          where: { reservationId: { in: existingIds } },
        });
        await tx.courtBooking.deleteMany({
          where: { reservationId: { in: existingIds } },
        });
        await tx.reservation.deleteMany({
          where: { id: { in: existingIds } },
        });
      }

      for (const [index, slot] of slots.entries()) {
        const start = toInstant(date, slot.minute, venue.timezone);
        const end = new Date(start.getTime() + 3_600_000);
        const reference = references[index];
        const price = '800.00';
        await tx.reservation.create({
          data: {
            reference,
            venueId: venue.id,
            userId: player.id,
            status: slot.status,
            total: price,
            ...(slot.status === 'CONFIRMED'
              ? { confirmedAt: now }
              : slot.status === 'PAYMENT_SUBMITTED'
                ? {
                    submittedAt: now,
                    proofReferenceNumber: `DEV-${dateString.replaceAll('-', '')}-${index + 1}`,
                  }
                : { holdExpiresAt: new Date(now.getTime() + 15 * 60_000) }),
            bookings: {
              create: {
                venueId: venue.id,
                courtId: slot.court.id,
                userEmail: player.email,
                userId: player.id,
                bookDate: start,
                isActive: true,
                referenceId: reference,
                isOpenPlay: false,
                totalPrice: price,
                isPaid: slot.status === 'CONFIRMED',
              },
            },
            schedules: {
              create: {
                courtId: slot.court.id,
                venueId: venue.id,
                userEmail: player.email,
                userId: player.id,
                bookedDate: start,
                isVacant: false,
                isActive: true,
                hoursBooked: 1,
                dateTimeVacant: end,
                referenceId: reference,
              },
            },
          },
        });
      }

      return { kind: 'SEEDED', date: dateString, references };
    },
    { maxWait: 5_000, timeout: 30_000 },
  );
}
