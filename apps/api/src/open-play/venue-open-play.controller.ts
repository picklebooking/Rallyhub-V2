import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { VenueOpenPlayResponse } from '@workspace/shared';
import { CreateHostedGameDto } from './dto/create-hosted-game.dto';
import { VenueOpenPlayQueryDto } from './dto';
import { VenueOpenPlayService } from './venue-open-play.service';

@Controller({ path: 'venues/:venueId/open-play', version: '1' })
export class VenueOpenPlayController {
  constructor(private readonly service: VenueOpenPlayService) {}

  @Post(':bookingId/cancel')
  @HttpCode(204)
  cancel(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Session() session: UserSession,
  ) {
    return this.service.cancel(venueId, session.user.id, bookingId);
  }

  @Post()
  create(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Body() dto: CreateHostedGameDto,
    @Session() session: UserSession,
  ) {
    return this.service.create(venueId, session.user.id, dto);
  }

  @Get()
  list(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Query() query: VenueOpenPlayQueryDto,
    @Session() session: UserSession,
  ): Promise<VenueOpenPlayResponse> {
    return this.service.list(venueId, session.user.id, query.from, query.to);
  }
}
