import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type {
  CreateOwnerInviteResponse,
  ListOwnerInvitesResponse,
} from '@workspace/shared';
import { CreateOwnerInviteDto } from './dto/create-owner-invite.dto';
import { OwnerInvitesService } from './owner-invites.service';

@Controller({ path: 'admin/owner-invites', version: '1' })
export class OwnerInvitesAdminController {
  constructor(private readonly service: OwnerInvitesService) {}

  @Post()
  create(
    @Session() session: UserSession,
    @Body() dto: CreateOwnerInviteDto,
  ): Promise<CreateOwnerInviteResponse> {
    return this.service.create(session.user.id, dto);
  }

  @Get()
  list(@Session() session: UserSession): Promise<ListOwnerInvitesResponse> {
    return this.service.list(session.user.id);
  }

  @Delete(':id')
  @HttpCode(204)
  revoke(
    @Session() session: UserSession,
    @Param('id') id: string,
  ): Promise<void> {
    return this.service.revoke(session.user.id, id);
  }
}
