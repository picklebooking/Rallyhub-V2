import {
  Body,
  Patch,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { IsIn } from 'class-validator';
import type { VenueTeamResponse } from '@workspace/shared';
import { VenueTeamService } from './venue-team.service';

class ChangeTeamRoleDto {
  @IsIn(['OWNER', 'STAFF']) role!: 'OWNER' | 'STAFF';
}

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

  @Patch(':memberId')
  changeRole(
    @Param('venueId', ParseUUIDPipe) id: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() dto: ChangeTeamRoleDto,
    @Session() s: UserSession,
  ) {
    return this.service.changeRole(id, s.user.id, memberId, dto.role);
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
