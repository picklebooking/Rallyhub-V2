import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { VenueScheduleResponse } from '@workspace/shared';
import { VenueScheduleQueryDto } from './dto/venue-schedule-query.dto';
import { VenueScheduleService } from './venue-schedule.service';

@Controller({ path: 'venues/:venueId/schedule', version: '1' })
export class VenueScheduleController {
  constructor(private readonly service: VenueScheduleService) {}

  @Get()
  getRange(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Query() query: VenueScheduleQueryDto,
    @Session() session: UserSession,
  ): Promise<VenueScheduleResponse> {
    return this.service.getRange(
      venueId,
      session.user.id,
      query.from,
      query.to,
      query.includeCancelled ?? false,
    );
  }
}
