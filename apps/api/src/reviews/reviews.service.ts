import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  MyVenueReviewResponse,
  ReportedReviewsResponse,
  ReviewPromptsResponse,
  ReviewReportReason,
  ReviewTag,
  VenueReviewsResponse,
} from '@workspace/shared';
import { AuthorizationService } from '../authorization/authorization.service';
import { ErrorConstant } from '../constants/error-code.constant';
import type { SaveReviewDto } from './dto/review.dto';
import { ReviewsRepository } from './reviews.repository';

/** "Jo Santos Cruz" -> "Jo C." */
export function authorName(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1] : '';
  return last ? `${words[0]} ${last[0].toUpperCase()}.` : words[0] || 'Player';
}

@Injectable()
export class ReviewsService {
  constructor(
    private readonly repository: ReviewsRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  private async venue(slug: string) {
    const venue = await this.repository.findPublicVenue(slug);
    if (!venue) throw new NotFoundException('Venue not found');
    return venue;
  }

  private forbidden(): ForbiddenException {
    return new ForbiddenException(
      ErrorConstant.AUTHORIZATION_MESSAGES.FORBIDDEN,
    );
  }

  async list(slug: string): Promise<VenueReviewsResponse> {
    const { id } = await this.venue(slug);
    const [ratings, latest] = await Promise.all([
      this.repository.ratings(id),
      this.repository.latest(id),
    ]);
    const booked = await this.repository.whoPlayed(
      id,
      latest.map((review) => review.userId),
      new Date(),
    );
    const stars = [0, 0, 0, 0, 0];
    const tags = new Map<string, number>();
    for (const row of ratings) {
      stars[row.rating - 1] += 1;
      for (const tag of row.tags) tags.set(tag, (tags.get(tag) ?? 0) + 1);
    }
    const total = ratings.reduce((sum, row) => sum + row.rating, 0);
    return {
      average: ratings.length
        ? Math.round((total / ratings.length) * 10) / 10
        : null,
      count: ratings.length,
      stars,
      tags: [...tags]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([tag, count]) => ({ tag: tag as ReviewTag, count })),
      reviews: latest.map((review) => ({
        id: review.id,
        author: authorName(review.user.name),
        rating: review.rating,
        tags: review.tags as ReviewTag[],
        comment: review.comment,
        createdAt: review.createdAt.toISOString(),
        reply: review.reply,
        booked: booked.has(review.userId),
      })),
    };
  }

  async mine(
    slug: string,
    user: { id: string; emailVerified: boolean },
  ): Promise<MyVenueReviewResponse> {
    const venue = await this.venue(slug);
    const [roles, review, canRemove] = await Promise.all([
      this.repository.teamRoles(user.id, venue),
      this.repository.findMine(venue.id, user.id),
      this.authorization.isPlatformAdmin(user.id),
    ]);
    return {
      blocked: roles.length
        ? 'TEAM'
        : review?.removedAt
          ? 'REMOVED'
          : user.emailVerified
            ? null
            : 'UNVERIFIED',
      review:
        review && !review.removedAt
          ? {
              rating: review.rating,
              tags: review.tags as ReviewTag[],
              comment: review.comment,
            }
          : null,
      canReport: user.emailVerified,
      canReply: roles.includes('OWNER'),
      canRemove,
    };
  }

  async save(
    slug: string,
    user: { id: string; emailVerified: boolean },
    dto: SaveReviewDto,
  ): Promise<void> {
    if (!user.emailVerified) throw this.forbidden();
    const venue = await this.venue(slug);
    // The team can't rate its own venue.
    if ((await this.repository.teamRoles(user.id, venue)).length)
      throw this.forbidden();
    if ((await this.repository.findMine(venue.id, user.id))?.removedAt)
      throw this.forbidden();
    await this.repository.save(venue.id, user.id, {
      rating: dto.rating,
      tags: dto.tags,
      comment: dto.comment || null,
    });
  }

  async report(
    slug: string,
    reviewId: string,
    user: { id: string; emailVerified: boolean },
    reason: ReviewReportReason,
  ): Promise<void> {
    if (!user.emailVerified) throw this.forbidden();
    const venue = await this.venue(slug);
    if (!(await this.repository.report(venue.id, reviewId, user.id, reason)))
      throw new NotFoundException('Review not found');
  }

  async reported(userId: string): Promise<ReportedReviewsResponse> {
    await this.authorization.assertPlatformAdmin(userId);
    const rows = await this.repository.reported();
    return {
      reviews: rows
        .map((row) => {
          const reasons = new Map<string, number>();
          for (const { reason } of row.reports)
            reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
          return {
            id: row.id,
            venueName: row.venue.name,
            venueSlug: row.venue.slug,
            author: authorName(row.user.name),
            rating: row.rating,
            comment: row.comment,
            reasons: [...reasons].map(([reason, count]) => ({
              reason: reason as ReviewReportReason,
              count,
            })),
            lastReportedAt: new Date(
              Math.max(...row.reports.map((r) => +r.createdAt)),
            ).toISOString(),
          };
        })
        .sort((a, b) => b.lastReportedAt.localeCompare(a.lastReportedAt)),
    };
  }

  /** Admin list actions; work even when the venue is no longer public. */
  async removeAsAdmin(reviewId: string, userId: string): Promise<void> {
    await this.authorization.assertPlatformAdmin(userId);
    if (!(await this.repository.remove(reviewId)))
      throw new NotFoundException('Review not found');
  }

  async keep(reviewId: string, userId: string): Promise<void> {
    await this.authorization.assertPlatformAdmin(userId);
    await this.repository.dismissReports(reviewId);
  }

  async reply(
    slug: string,
    reviewId: string,
    userId: string,
    reply: string,
  ): Promise<void> {
    const venue = await this.venue(slug);
    const roles = await this.repository.teamRoles(userId, venue);
    if (!roles.includes('OWNER')) throw this.forbidden();
    if (!(await this.repository.reply(venue.id, reviewId, reply || null)))
      throw new NotFoundException('Review not found');
  }

  async remove(slug: string, reviewId: string, userId: string): Promise<void> {
    await this.authorization.assertPlatformAdmin(userId);
    const venue = await this.venue(slug);
    if (!(await this.repository.remove(reviewId, venue.id)))
      throw new NotFoundException('Review not found');
  }

  async prompts(userId: string): Promise<ReviewPromptsResponse> {
    const venues = await this.repository.unreviewed(userId, new Date());
    return {
      venues: venues.map((venue) => ({
        ...venue,
        playedAt: venue.playedAt.toISOString(),
      })),
    };
  }
}
