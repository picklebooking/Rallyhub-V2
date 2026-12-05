import { ActivityLogModule } from '../activity-log/activity-log.module';
import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { TenantMemberController } from './tenant-member.controller';
import { TenantMemberRepository } from './tenant-member.repository';
import { TenantMemberService } from './tenant-member.service';
import { VenueTeamController } from './venue-team.controller';
import { VenueTeamRepository } from './venue-team.repository';
import { VenueTeamService } from './venue-team.service';

@Module({
  imports: [ActivityLogModule, AuthorizationModule],
  controllers: [TenantMemberController, VenueTeamController],
  providers: [
    TenantMemberService,
    TenantMemberRepository,
    VenueTeamRepository,
    VenueTeamService,
  ],
})
export class TenantMemberModule {}
