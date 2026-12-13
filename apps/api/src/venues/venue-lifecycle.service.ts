import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '../authorization/authorization.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { VenueLifecycleRepository } from './venue-lifecycle.repository';
@Injectable()
export class VenueLifecycleService {
  constructor(
    private readonly repository: VenueLifecycleRepository,
    private readonly authorization: AuthorizationService,
    private readonly activity: ActivityLogService,
  ) {}
  private async authorize(id: string, userId: string) {
    const venue = await this.repository.findVenue(id);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.authorization.assertCanEditTenant(userId, venue.tenantId);
    return venue;
  }
  async check(id: string, userId: string) {
    const venue = await this.authorize(id, userId);
    return this.repository.check(id, venue.tenantId);
  }
  pause(id: string, userId: string) {
    return this.change(id, userId, 'pause');
  }
  resume(id: string, userId: string) {
    return this.change(id, userId, 'resume');
  }
  close(id: string, userId: string, name: string) {
    return this.change(id, userId, 'close', name);
  }
  private async change(
    id: string,
    userId: string,
    action: 'pause' | 'resume' | 'close',
    name?: string,
  ): Promise<void> {
    const venue = await this.authorize(id, userId);
    if (action === 'close' && name !== venue.name)
      throw new BadRequestException('Enter the exact venue name.');
    const actor = await this.activity.resolveActor(userId, venue.tenantId);
    await this.repository.change(id, venue.tenantId, action, actor, name);
  }
}
