import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  AllowAnonymous,
  Session,
  type UserSession,
} from '@thallesp/nestjs-better-auth';
import { Throttle } from '@nestjs/throttler';
import type {
  PreviewOwnerInviteResponse,
  RedeemOwnerInviteResponse,
} from '@workspace/shared';
import { PreviewOwnerInviteDto } from './dto/preview-owner-invite.dto';
import { RedeemOwnerInviteDto } from './dto/redeem-owner-invite.dto';
import { OwnerInvitesService } from './owner-invites.service';

@Controller({ path: 'owner-invites', version: '1' })
export class OwnerInvitesPublicController {
  constructor(private readonly service: OwnerInvitesService) {}

  @Post('preview')
  @AllowAnonymous()
  @Throttle({ default: { limit: 10, ttl: 60_000, blockDuration: 60_000 } })
  @HttpCode(200)
  preview(
    @Body() dto: PreviewOwnerInviteDto,
  ): Promise<PreviewOwnerInviteResponse> {
    return this.service.preview(dto.token);
  }

  @Post('redeem')
  @Throttle({ default: { limit: 10, ttl: 60_000, blockDuration: 60_000 } })
  redeem(
    @Session() session: UserSession,
    @Body() dto: RedeemOwnerInviteDto,
  ): Promise<RedeemOwnerInviteResponse> {
    return this.service.redeem(
      {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      },
      dto,
    );
  }
}
