import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  AllowAnonymous,
  Session,
  type UserSession,
} from '@thallesp/nestjs-better-auth';
import { TeamInvitesService } from './team-invites.service';
import {
  CreateTeamInviteDto,
  TeamInviteTokenDto,
} from './dto/create-team-invite.dto';
@Controller({ path: 'venues/:venueId/team/invites', version: '1' })
export class TeamInvitesController {
  constructor(private readonly service: TeamInvitesService) {}
  @Get() @Header('Cache-Control', 'private, no-store') list(
    @Param('venueId', ParseUUIDPipe) id: string,
    @Session() s: UserSession,
  ) {
    return this.service.list(id, s.user.id);
  }
  @Post() @Header('Cache-Control', 'private, no-store') create(
    @Param('venueId', ParseUUIDPipe) id: string,
    @Session() s: UserSession,
    @Body() dto: CreateTeamInviteDto,
  ) {
    return this.service.create(id, s.user.id, dto.email, dto.role);
  }
  @Post(':inviteId/resend')
  @Header('Cache-Control', 'private, no-store')
  resend(
    @Param('venueId', ParseUUIDPipe) id: string,
    @Param('inviteId', ParseUUIDPipe) inviteId: string,
    @Session() s: UserSession,
  ) {
    return this.service.create(id, s.user.id, '', 'STAFF', inviteId);
  }
  @Delete(':inviteId') @HttpCode(204) revoke(
    @Param('venueId', ParseUUIDPipe) id: string,
    @Param('inviteId', ParseUUIDPipe) inviteId: string,
    @Session() s: UserSession,
  ) {
    return this.service.revoke(id, s.user.id, inviteId);
  }
}
@Controller({ path: 'team-invites', version: '1' })
export class TeamInviteAcceptController {
  constructor(private readonly service: TeamInvitesService) {}
  @Post('preview')
  @AllowAnonymous()
  @Header('Cache-Control', 'private, no-store')
  preview(@Body() dto: TeamInviteTokenDto) {
    return this.service.preview(dto.token);
  }
  @Post('accept') @Header('Cache-Control', 'private, no-store') accept(
    @Body() dto: TeamInviteTokenDto,
    @Session() s: UserSession,
  ) {
    return this.service.accept(dto.token, s.user);
  }
}
