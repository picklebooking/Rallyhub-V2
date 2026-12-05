import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ActivityLogRepository } from './activity-log.repository';
import { ActivityLogService } from './activity-log.service';

@Module({
  imports: [PrismaModule],
  providers: [ActivityLogRepository, ActivityLogService],
  exports: [ActivityLogService, ActivityLogRepository],
})
export class ActivityLogModule {}
