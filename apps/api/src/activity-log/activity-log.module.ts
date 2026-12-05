import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ActivityLogController } from './activity-log.controller';
import { ActivityLogExportSettings } from './activity-log-export-settings';
import { ActivityLogRepository } from './activity-log.repository';
import { ActivityLogService } from './activity-log.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [ActivityLogController],
  providers: [
    ActivityLogRepository,
    ActivityLogService,
    ActivityLogExportSettings,
  ],
  exports: [ActivityLogService, ActivityLogRepository],
})
export class ActivityLogModule {}
