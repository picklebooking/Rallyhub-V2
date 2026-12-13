import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  AllowAnonymous,
  Session,
  type UserSession,
} from '@thallesp/nestjs-better-auth';
import type {
  MyVenueReviewResponse,
  ReportedReviewsResponse,
  ReviewPromptsResponse,
  VenueReviewsResponse,
} from '@workspace/shared';
import {
  ReplyReviewDto,
  ReportReviewDto,
  SaveReviewDto,
} from './dto/review.dto';
import { ReviewsService } from './reviews.service';

const WRITE_LIMIT = { default: { limit: 20, ttl: 60_000 } };

@Controller({ path: 'reviews', version: '1' })
export class ReviewsController {
  constructor(private readonly service: ReviewsService) {}

  @Get('prompts')
  prompts(@Session() session: UserSession): Promise<ReviewPromptsResponse> {
    return this.service.prompts(session.user.id);
  }

  @Get('venues/:slug')
  @AllowAnonymous()
  list(@Param('slug') slug: string): Promise<VenueReviewsResponse> {
    return this.service.list(slug);
  }

  @Get('venues/:slug/mine')
  mine(
    @Param('slug') slug: string,
    @Session() session: UserSession,
  ): Promise<MyVenueReviewResponse> {
    return this.service.mine(slug, session.user);
  }

  @Put('venues/:slug/mine')
  @Throttle(WRITE_LIMIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  save(
    @Param('slug') slug: string,
    @Body() dto: SaveReviewDto,
    @Session() session: UserSession,
  ): Promise<void> {
    return this.service.save(slug, session.user, dto);
  }

  @Put('venues/:slug/:reviewId/reply')
  @Throttle(WRITE_LIMIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  reply(
    @Param('slug') slug: string,
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Body() dto: ReplyReviewDto,
    @Session() session: UserSession,
  ): Promise<void> {
    return this.service.reply(slug, reviewId, session.user.id, dto.reply);
  }

  @Post('venues/:slug/:reviewId/report')
  @Throttle(WRITE_LIMIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  report(
    @Param('slug') slug: string,
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Body() dto: ReportReviewDto,
    @Session() session: UserSession,
  ): Promise<void> {
    return this.service.report(slug, reviewId, session.user, dto.reason);
  }

  @Delete('venues/:slug/:reviewId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('slug') slug: string,
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Session() session: UserSession,
  ): Promise<void> {
    return this.service.remove(slug, reviewId, session.user.id);
  }
}

/** Platform admins only; the service checks. */
@Controller({ path: 'admin/reviews', version: '1' })
export class ReviewsAdminController {
  constructor(private readonly service: ReviewsService) {}

  @Get('reported')
  reported(@Session() session: UserSession): Promise<ReportedReviewsResponse> {
    return this.service.reported(session.user.id);
  }

  @Delete(':reviewId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Session() session: UserSession,
  ): Promise<void> {
    return this.service.removeAsAdmin(reviewId, session.user.id);
  }

  @Delete(':reviewId/reports')
  @HttpCode(HttpStatus.NO_CONTENT)
  keep(
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Session() session: UserSession,
  ): Promise<void> {
    return this.service.keep(reviewId, session.user.id);
  }
}
