import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type {
  EquipmentItem,
  EquipmentRentalSettingResponse,
  RemoveEquipmentResponse,
  VenueEquipmentResponse,
} from '@workspace/shared';
import {
  SaveEquipmentDto,
  SetEquipmentActiveDto,
  SetEquipmentRentalDto,
} from './dto/save-equipment.dto';
import { EquipmentService } from './equipment.service';

/** Venue-admin equipment catalog. Every route requires manage rights on the venue. */
@Controller({ path: 'venues/:venueId', version: '1' })
export class EquipmentController {
  constructor(private readonly service: EquipmentService) {}

  @Get('equipment')
  list(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Session() session: UserSession,
  ): Promise<VenueEquipmentResponse> {
    return this.service.list(venueId, session.user.id);
  }

  @Post('equipment')
  create(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Body() input: SaveEquipmentDto,
    @Session() session: UserSession,
  ): Promise<EquipmentItem> {
    return this.service.create(venueId, session.user.id, input);
  }

  @Patch('equipment/:equipmentId')
  update(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('equipmentId', ParseUUIDPipe) equipmentId: string,
    @Body() input: SaveEquipmentDto,
    @Session() session: UserSession,
  ): Promise<EquipmentItem> {
    return this.service.update(venueId, equipmentId, session.user.id, input);
  }

  @Put('equipment/:equipmentId/active')
  setActive(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('equipmentId', ParseUUIDPipe) equipmentId: string,
    @Body() input: SetEquipmentActiveDto,
    @Session() session: UserSession,
  ): Promise<EquipmentItem> {
    return this.service.setActive(
      venueId,
      equipmentId,
      session.user.id,
      input.isActive,
    );
  }

  @Delete('equipment/:equipmentId')
  remove(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('equipmentId', ParseUUIDPipe) equipmentId: string,
    @Session() session: UserSession,
  ): Promise<RemoveEquipmentResponse> {
    return this.service.remove(venueId, equipmentId, session.user.id);
  }

  @Put('equipment-rental')
  setRental(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Body() input: SetEquipmentRentalDto,
    @Session() session: UserSession,
  ): Promise<EquipmentRentalSettingResponse> {
    return this.service.setRentalEnabled(
      venueId,
      session.user.id,
      input.enabled,
    );
  }
}
