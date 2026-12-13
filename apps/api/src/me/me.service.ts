import { Injectable } from '@nestjs/common';
import type {
  ManagedVenuesResponse,
  MyReservationsResponse,
  PlatformAccessResponse,
} from '@workspace/shared';
import { AuthorizationRepository } from '../authorization/authorization.repository';
import { ReservationsService } from '../reservations/reservations.service';

@Injectable()
export class MeService {
  constructor(
    private readonly authorization: AuthorizationRepository,
    private readonly reservations: ReservationsService,
  ) {}
  async platformAccess(userId: string): Promise<PlatformAccessResponse> {
    return {
      isPlatformAdmin: await this.authorization.isPlatformAdmin(userId),
    };
  }

  async managedVenues(userId: string): Promise<ManagedVenuesResponse> {
    return { venues: await this.authorization.managedVenues(userId) };
  }

  myReservations(userId: string): Promise<MyReservationsResponse> {
    return this.reservations.listMineLive(userId);
  }
}
