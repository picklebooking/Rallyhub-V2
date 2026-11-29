import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { OpenPlayTokenHelper } from '../helper/open-play-token.helper';
import { OpenPlayController } from './open-play.controller';
import { OpenPlayRepository } from './open-play.repository';
import { OpenPlayService } from './open-play.service';
import { VenueOpenPlayController } from './venue-open-play.controller';
import { VenueOpenPlayService } from './venue-open-play.service';

@Module({
  imports: [AuthorizationModule],
  controllers: [OpenPlayController, VenueOpenPlayController],
  providers: [
    OpenPlayService,
    VenueOpenPlayService,
    OpenPlayRepository,
    OpenPlayTokenHelper,
  ],
})
export class OpenPlayModule {}
