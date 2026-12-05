import { VenueClosuresRepository } from './venue-closures.repository';
import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { AuthorizationModule } from '../authorization/authorization.module';
import { VenueClosuresController } from './venue-closures.controller';
import { VenueClosuresService } from './venue-closures.service';

@Module({
  imports: [ActivityLogModule, AuthorizationModule],
  controllers: [VenueClosuresController],
  providers: [VenueClosuresService, VenueClosuresRepository],
})
export class VenueClosuresModule {}
