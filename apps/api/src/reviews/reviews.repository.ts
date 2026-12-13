import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const PUBLIC_VENUE = {
  status: 'ACTIVE',
  tenant: { status: 'ACTIVE' },
} satisfies Prisma.VenueWhereInput;

/** Reason written over reports an admin chose to keep the review against. */
const DISMISSED = 'DISMISSED';

@Injectable()
export class ReviewsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findPublicVenue(
    slug: string,
  ): Promise<{ id: string; tenantId: string } | null> {
    return this.prisma.db.venue.findFirst({
      where: { slug, ...PUBLIC_VENUE },
      select: { id: true, tenantId: true },
    });
  }

  /** Which of these users have a finished booking at the venue. */
  async whoPlayed(
    venueId: string,
    userIds: string[],
    now: Date,
  ): Promise<Set<string>> {
    const rows = await this.prisma.db.reservation.findMany({
      where: {
        venueId,
        userId: { in: userIds },
        status: 'CONFIRMED',
        schedules: { some: { dateTimeVacant: { lte: now } } },
      },
      select: { userId: true },
      distinct: ['userId'],
    });
    return new Set(rows.flatMap((row) => (row.userId ? [row.userId] : [])));
  }

  /** Roles the user holds that cover this venue. */
  async teamRoles(
    userId: string,
    venue: { id: string; tenantId: string },
  ): Promise<string[]> {
    const members = await this.prisma.db.tenantMember.findMany({
      where: {
        userId,
        tenantId: venue.tenantId,
        isActive: true,
        OR: [{ venueId: null }, { venueId: venue.id }],
      },
      select: { role: true },
    });
    return members.map((member) => member.role);
  }

  // ponytail: reads every rating for the venue; aggregate in SQL if one venue
  // ever collects thousands.
  ratings(venueId: string) {
    return this.prisma.db.venueReview.findMany({
      where: { venueId, removedAt: null },
      select: { rating: true, tags: true },
    });
  }

  latest(venueId: string) {
    return this.prisma.db.venueReview.findMany({
      where: { venueId, removedAt: null },
      include: { user: { select: { name: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 50,
    });
  }

  findMine(venueId: string, userId: string) {
    return this.prisma.db.venueReview.findUnique({
      where: { venueId_userId: { venueId, userId } },
      select: { rating: true, tags: true, comment: true, removedAt: true },
    });
  }

  async save(
    venueId: string,
    userId: string,
    data: { rating: number; tags: string[]; comment: string | null },
  ): Promise<void> {
    const review = await this.prisma.db.venueReview.upsert({
      where: { venueId_userId: { venueId, userId } },
      create: { venueId, userId, ...data },
      update: data,
    });
    // New wording may be reported again.
    await this.prisma.db.reviewReport.deleteMany({
      where: { reviewId: review.id, reason: DISMISSED },
    });
  }

  /** Scoped by venue so one venue's owner can't touch another's review. */
  async reply(
    venueId: string,
    reviewId: string,
    reply: string | null,
  ): Promise<number> {
    const { count } = await this.prisma.db.venueReview.updateMany({
      where: { id: reviewId, venueId, removedAt: null },
      data: { reply, repliedAt: reply === null ? null : new Date() },
    });
    return count;
  }

  /** Hides a review and closes its reports. */
  async remove(reviewId: string, venueId?: string): Promise<number> {
    const { count } = await this.prisma.db.venueReview.updateMany({
      where: { id: reviewId, venueId, removedAt: null },
      data: { removedAt: new Date() },
    });
    if (count) await this.dismissReports(reviewId);
    return count;
  }

  async report(
    venueId: string,
    reviewId: string,
    userId: string,
    reason: string,
  ): Promise<boolean> {
    const review = await this.prisma.db.venueReview.findFirst({
      where: { id: reviewId, venueId, removedAt: null },
      select: { id: true },
    });
    if (!review) return false;
    await this.prisma.db.reviewReport.createMany({
      data: { reviewId, userId, reason },
      skipDuplicates: true,
    });
    await this.prisma.db.reviewReport.updateMany({
      where: { reviewId, userId, reason: { not: DISMISSED } },
      data: { reason },
    });
    return true;
  }

  reported() {
    return this.prisma.db.venueReview.findMany({
      where: {
        removedAt: null,
        reports: { some: { reason: { not: DISMISSED } } },
      },
      include: {
        user: { select: { name: true } },
        venue: { select: { name: true, slug: true } },
        reports: {
          where: { reason: { not: DISMISSED } },
          select: { reason: true, createdAt: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });
  }

  /** Closes the open reports; the same accounts can't raise them again. */
  async dismissReports(reviewId: string): Promise<void> {
    await this.prisma.db.reviewReport.updateMany({
      where: { reviewId },
      data: { reason: DISMISSED },
    });
  }

  /** Public venues the user has played at and not reviewed, newest first. */
  async unreviewed(userId: string, now: Date) {
    const rows = await this.prisma.db.courtSchedule.findMany({
      where: {
        dateTimeVacant: { lte: now },
        reservation: { userId, status: 'CONFIRMED' },
        court: {
          venue: { ...PUBLIC_VENUE, reviews: { none: { userId } } },
        },
      },
      select: {
        venueId: true,
        dateTimeVacant: true,
        court: { select: { venue: { select: { slug: true, name: true } } } },
      },
      orderBy: { dateTimeVacant: 'desc' },
      take: 200,
    });
    const venues = new Map<
      string,
      { slug: string; name: string; playedAt: Date }
    >();
    for (const row of rows)
      if (!venues.has(row.venueId))
        venues.set(row.venueId, {
          ...row.court.venue,
          playedAt: row.dateTimeVacant,
        });
    return [...venues.values()];
  }
}
