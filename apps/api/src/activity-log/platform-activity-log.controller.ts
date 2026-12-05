import { Controller, Get, Query } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { ListActivityLogResponse } from '@workspace/shared';
import { ActivityLogService } from './activity-log.service';
import { ListActivityLogDto } from './dto/list-activity-log.dto';

/** Platform-level (null tenant) entries. Read-only, platform admins only. */
@Controller({ path: 'activity-log/platform', version: '1' })
export class PlatformActivityLogController {
  constructor(private readonly service: ActivityLogService) {}

  @Get()
  list(
    @Query() query: ListActivityLogDto,
    @Session() session: UserSession,
  ): Promise<ListActivityLogResponse> {
    return this.service.listPlatform(session.user.id, query);
  }
}
