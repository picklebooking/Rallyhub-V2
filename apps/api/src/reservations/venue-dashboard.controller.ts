import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { VenueDashboardResponse } from '@workspace/shared';
import { VenueDashboardQueryDto } from './dto/venue-dashboard-query.dto';
import { VenueDashboardService } from './venue-dashboard.service';

@Controller({ path: 'venues/:venueId/dashboard', version: '1' })
export class VenueDashboardController {
  constructor(private readonly service: VenueDashboardService) {}

  @Get()
  getDashboard(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Query() query: VenueDashboardQueryDto,
    @Session() session: UserSession,
  ): Promise<VenueDashboardResponse> {
    return this.service.getDashboard(venueId, session.user.id, query.date);
  }
}
