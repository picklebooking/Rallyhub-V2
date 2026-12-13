import { Injectable, NotFoundException } from '@nestjs/common';
import type { ListVenueRequestsResponse } from '@workspace/shared';
import { AuthorizationService } from '../authorization/authorization.service';
import type { CreateVenueRequestDto } from './dto/create-venue-request.dto';
import { VenueRequestsRepository } from './venue-requests.repository';

/** Enough for someone to correct a typo; more than this is noise. */
const MAX_OPEN_PER_EMAIL = 3;

@Injectable()
export class VenueRequestsService {
  constructor(
    private readonly repository: VenueRequestsRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  /**
   * Stores a request from the public form. A bot or a repeat sender gets the
   * same answer as anyone else, so the endpoint reveals nothing.
   */
  async create(dto: CreateVenueRequestDto): Promise<void> {
    const { website, ...request } = dto;
    if (website) return;
    await this.repository.createWithinCap(request, MAX_OPEN_PER_EMAIL);
  }

  async list(actorId: string): Promise<ListVenueRequestsResponse> {
    await this.authorization.assertPlatformAdmin(actorId);
    const requests = await this.repository.list();
    return {
      requests: requests.map(({ handledAt, createdAt, ...request }) => ({
        ...request,
        handledAt: handledAt?.toISOString() ?? null,
        createdAt: createdAt.toISOString(),
      })),
    };
  }

  async setHandled(
    actorId: string,
    id: string,
    handled: boolean,
  ): Promise<void> {
    await this.authorization.assertPlatformAdmin(actorId);
    const found = await this.repository.setHandled(
      id,
      handled ? new Date() : null,
    );
    if (!found) throw new NotFoundException('Request not found');
  }
}
