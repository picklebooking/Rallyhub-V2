import { Injectable, Logger } from '@nestjs/common';
import type { ActivityActor } from '../activity-log/activity-log.types';
import { VenueActivationRepository } from './venue-activation.repository';

@Injectable()
export class VenueActivationService {
  private readonly logger = new Logger(VenueActivationService.name);

  constructor(private readonly repository: VenueActivationRepository) {}

  async activateIfReady(venueId: string, actor: ActivityActor): Promise<void> {
    try {
      await this.repository.activateIfReady(venueId, actor);
    } catch {
      this.logger.error(`Could not activate ready venue ${venueId}.`);
    }
  }
}
