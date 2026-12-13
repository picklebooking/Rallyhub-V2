import { Controller, Get } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type {
  ManagedVenuesResponse,
  MyReservationsResponse,
  PlatformAccessResponse,
} from '@workspace/shared';
import { MeService } from './me.service';

@Controller({ path: 'me', version: '1' })
export class MeController {
  constructor(private readonly service: MeService) {}
  @Get('platform-access')
  platformAccess(
    @Session() session: UserSession,
  ): Promise<PlatformAccessResponse> {
    return this.service.platformAccess(session.user.id);
  }

  @Get('managed-venues')
  managedVenues(
    @Session() session: UserSession,
  ): Promise<ManagedVenuesResponse> {
    return this.service.managedVenues(session.user.id);
  }

  @Get('reservations')
  myReservations(
    @Session() session: UserSession,
  ): Promise<MyReservationsResponse> {
    return this.service.myReservations(session.user.id);
  }
}
