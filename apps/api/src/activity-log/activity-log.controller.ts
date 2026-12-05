import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type {
  ActivityLogFiltersResponse,
  ListActivityLogResponse,
} from '@workspace/shared';
import { ActivityLogService } from './activity-log.service';
import { ListActivityLogDto } from './dto/list-activity-log.dto';

/** Read-only on purpose: the log has no mutating route. */
@Controller({ path: 'tenants/:tenantId/activity-log', version: '1' })
export class ActivityLogController {
  constructor(private readonly service: ActivityLogService) {}

  @Get()
  list(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListActivityLogDto,
    @Session() session: UserSession,
  ): Promise<ListActivityLogResponse> {
    return this.service.list(session.user.id, tenantId, query);
  }

  @Get('export')
  async exportCsv(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListActivityLogDto,
    @Session() session: UserSession,
    @Res({ passthrough: true }) response: Response,
  ): Promise<string> {
    const result = await this.service.exportCsv(
      session.user.id,
      tenantId,
      query,
    );
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    if (result.truncated) response.setHeader('X-Truncated', 'true');
    return result.csv;
  }

  @Get('filters')
  filters(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Session() session: UserSession,
  ): Promise<ActivityLogFiltersResponse> {
    return this.service.filters(session.user.id, tenantId);
  }
}
