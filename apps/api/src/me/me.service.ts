import { Injectable } from '@nestjs/common';
import type { ManagedVenuesResponse } from '@workspace/shared';
import { AuthorizationRepository } from '../authorization/authorization.repository';

@Injectable()
export class MeService {
  constructor(private readonly authorization: AuthorizationRepository) {}
  async managedVenues(userId: string): Promise<ManagedVenuesResponse> {
    return { venues: await this.authorization.managedVenues(userId) };
  }
}
