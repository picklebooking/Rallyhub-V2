import { Injectable } from '@nestjs/common';
import type {
  ManagedVenuesResponse,
  MyReservationsResponse,
} from '@workspace/shared';
import { AuthorizationRepository } from '../authorization/authorization.repository';
import { ReservationsService } from '../reservations/reservations.service';

@Injectable()
export class MeService {
  constructor(
    private readonly authorization: AuthorizationRepository,
    private readonly reservations: ReservationsService,
  ) {}
  async managedVenues(userId: string): Promise<ManagedVenuesResponse> {
    return { venues: await this.authorization.managedVenues(userId) };
  }

  myReservations(userId: string): Promise<MyReservationsResponse> {
    return this.reservations.listMineLive(userId);
  }
}
