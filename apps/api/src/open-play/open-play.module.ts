import { StaffOpenPlayCancelRepository } from './staff-open-play-cancel.repository';
import { MailModule } from '../mail/mail.module';
import { HostedGameRepository } from './hosted-game.repository';
import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module';
import { AuthorizationModule } from '../authorization/authorization.module';
import { OpenPlayTokenHelper } from '../helper/open-play-token.helper';
import { OpenPlayController } from './open-play.controller';
import { OpenPlayRepository } from './open-play.repository';
import { OpenPlayService } from './open-play.service';
import { VenueOpenPlayController } from './venue-open-play.controller';
import { VenueOpenPlayService } from './venue-open-play.service';

@Module({
  imports: [ActivityLogModule, AuthorizationModule, MailModule],
  controllers: [OpenPlayController, VenueOpenPlayController],
  providers: [
    StaffOpenPlayCancelRepository,
    HostedGameRepository,
    OpenPlayService,
    VenueOpenPlayService,
    OpenPlayRepository,
    OpenPlayTokenHelper,
  ],
})
export class OpenPlayModule {}
