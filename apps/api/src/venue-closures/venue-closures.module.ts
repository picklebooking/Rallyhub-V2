import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { VenueClosuresController } from './venue-closures.controller';
import { VenueClosuresService } from './venue-closures.service';

@Module({
  imports: [AuthorizationModule],
  controllers: [VenueClosuresController],
  providers: [VenueClosuresService],
})
export class VenueClosuresModule {}
