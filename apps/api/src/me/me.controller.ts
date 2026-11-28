import { Controller, Get } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { ManagedVenuesResponse } from '@workspace/shared';
import { MeService } from './me.service';

@Controller({ path: 'me', version: '1' })
export class MeController {
  constructor(private readonly service: MeService) {}
  @Get('managed-venues')
  managedVenues(
    @Session() session: UserSession,
  ): Promise<ManagedVenuesResponse> {
    return this.service.managedVenues(session.user.id);
  }
}
