import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { VenueTeamResponse } from '@workspace/shared';
import { VenueTeamService } from './venue-team.service';

@Controller({ path: 'venues/:venueId/team', version: '1' })
export class VenueTeamController {
  constructor(private readonly service: VenueTeamService) {}

  @Get()
  list(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Session() session: UserSession,
  ): Promise<VenueTeamResponse> {
    return this.service.list(venueId, session.user.id);
  }

  @Delete(':memberId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Session() session: UserSession,
  ): Promise<void> {
    await this.service.remove(venueId, session.user.id, memberId);
  }
}
