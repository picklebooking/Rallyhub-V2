import { Injectable, Logger } from '@nestjs/common';
import { VenueActivationRepository } from './venue-activation.repository';

@Injectable()
export class VenueActivationService {
  private readonly logger = new Logger(VenueActivationService.name);

  constructor(private readonly repository: VenueActivationRepository) {}

  async activateIfReady(venueId: string): Promise<void> {
    try {
      await this.repository.activateIfReady(venueId);
    } catch {
      this.logger.error(`Could not activate ready venue ${venueId}.`);
    }
  }
}
