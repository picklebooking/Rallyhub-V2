import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ActivityLogController } from './activity-log.controller';
import { ActivityLogArchiveRepository } from './activity-log-archive.repository';
import { ActivityLogArchiveService } from './activity-log-archive.service';
import { ActivityLogExportSettings } from './activity-log-export-settings';
import { PlatformActivityLogController } from './platform-activity-log.controller';
import { ActivityLogRepository } from './activity-log.repository';
import { ActivityLogService } from './activity-log.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [ActivityLogController, PlatformActivityLogController],
  providers: [
    ActivityLogRepository,
    ActivityLogService,
    ActivityLogArchiveRepository,
    ActivityLogArchiveService,
    ActivityLogExportSettings,
  ],
  exports: [
    ActivityLogService,
    ActivityLogRepository,
    ActivityLogArchiveService,
  ],
})
export class ActivityLogModule {}
