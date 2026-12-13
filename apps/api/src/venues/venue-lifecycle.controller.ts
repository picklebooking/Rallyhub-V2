import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { IsString, MaxLength } from 'class-validator';
import { VenueLifecycleService } from './venue-lifecycle.service';
class CloseVenueDto {
  @IsString() @MaxLength(200) confirmName!: string;
}
@Controller({ path: 'venues/:venueId', version: '1' })
export class VenueLifecycleController {
  constructor(private readonly service: VenueLifecycleService) {}
  @Post('pause') @HttpCode(204) pause(
    @Param('venueId', ParseUUIDPipe) id: string,
    @Session() s: UserSession,
  ) {
    return this.service.pause(id, s.user.id);
  }
  @Post('resume') @HttpCode(204) resume(
    @Param('venueId', ParseUUIDPipe) id: string,
    @Session() s: UserSession,
  ) {
    return this.service.resume(id, s.user.id);
  }
  @Get('close-check') check(
    @Param('venueId', ParseUUIDPipe) id: string,
    @Session() s: UserSession,
  ) {
    return this.service.check(id, s.user.id);
  }
  @Post('close') @HttpCode(204) close(
    @Param('venueId', ParseUUIDPipe) id: string,
    @Session() s: UserSession,
    @Body() dto: CloseVenueDto,
  ) {
    return this.service.close(id, s.user.id, dto.confirmName);
  }
}
