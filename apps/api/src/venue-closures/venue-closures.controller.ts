import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { VenueClosure } from '@workspace/shared';
import { SaveVenueClosureDto } from './dto/save-venue-closure.dto';
import { VenueClosureRangeDto } from './dto/venue-closure-range.dto';
import { VenueClosuresService } from './venue-closures.service';

@Controller({ path: 'venues/:venueId/closures', version: '1' })
export class VenueClosuresController {
  constructor(private readonly service: VenueClosuresService) {}

  @Get()
  list(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Query() range: VenueClosureRangeDto,
    @Session() session: UserSession,
  ): Promise<VenueClosure[]> {
    return this.service.list(venueId, session.user.id, range.from, range.to);
  }

  @Post()
  create(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Body() input: SaveVenueClosureDto,
    @Session() session: UserSession,
  ): Promise<VenueClosure> {
    return this.service.create(venueId, session.user.id, input);
  }

  @Patch(':closureId')
  update(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('closureId', ParseUUIDPipe) closureId: string,
    @Body() input: SaveVenueClosureDto,
    @Session() session: UserSession,
  ): Promise<VenueClosure> {
    return this.service.update(venueId, closureId, session.user.id, input);
  }

  @Delete(':closureId')
  remove(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('closureId', ParseUUIDPipe) closureId: string,
    @Session() session: UserSession,
  ): Promise<VenueClosure> {
    return this.service.remove(venueId, closureId, session.user.id);
  }
}
