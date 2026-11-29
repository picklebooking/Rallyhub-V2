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
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { VenueTeamMember, VenueTeamResponse } from '@workspace/shared';
import { AddVenueTeamMemberDto } from './dto/add-venue-team-member.dto';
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

  @Post()
  add(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Body() dto: AddVenueTeamMemberDto,
    @Session() session: UserSession,
  ): Promise<VenueTeamMember> {
    return this.service.add(venueId, session.user.id, dto.email);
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
