import { Body, Controller, Get, HttpCode, Param, Patch } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { ListVenueRequestsResponse } from '@workspace/shared';
import { SetVenueRequestHandledDto } from './dto/set-venue-request-handled.dto';
import { VenueRequestsService } from './venue-requests.service';

@Controller({ path: 'admin/venue-requests', version: '1' })
export class VenueRequestsAdminController {
  constructor(private readonly service: VenueRequestsService) {}

  @Get()
  list(@Session() session: UserSession): Promise<ListVenueRequestsResponse> {
    return this.service.list(session.user.id);
  }

  @Patch(':id')
  @HttpCode(204)
  setHandled(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() dto: SetVenueRequestHandledDto,
  ): Promise<void> {
    return this.service.setHandled(session.user.id, id, dto.handled);
  }
}
