import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { VenueOpenPlayResponse } from '@workspace/shared';
import { VenueOpenPlayQueryDto } from './dto';
import { VenueOpenPlayService } from './venue-open-play.service';

@Controller({ path: 'venues/:venueId/open-play', version: '1' })
export class VenueOpenPlayController {
  constructor(private readonly service: VenueOpenPlayService) {}

  @Get()
  list(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Query() query: VenueOpenPlayQueryDto,
    @Session() session: UserSession,
  ): Promise<VenueOpenPlayResponse> {
    return this.service.list(venueId, session.user.id, query.from, query.to);
  }
}
