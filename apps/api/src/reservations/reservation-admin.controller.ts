import {
  Controller,
  Body,
  Post,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AllowAnonymous,
  Session,
  type UserSession,
} from '@thallesp/nestjs-better-auth';
import type { ListVenueReservationsResponse } from '@workspace/shared';
import { timingSafeEqual } from 'node:crypto';
import { ManualReservationService } from './manual-reservation.service';
import { CreateManualReservationDto } from './dto/create-manual-reservation.dto';
import type { ReservationResponse } from '@workspace/shared';
import { ReservationPaymentsService } from './reservation-payments.service';
import { ListVenueReservationsDto } from './dto/reservation-payment.dto';

@Controller({ path: 'venues/:venueId/reservations', version: '1' })
export class ReservationAdminController {
  constructor(
    private readonly service: ReservationPaymentsService,
    private readonly manual: ManualReservationService,
  ) {}
  @Post('manual')
  createManual(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Body() dto: CreateManualReservationDto,
    @Session() session: UserSession,
  ): Promise<ReservationResponse> {
    return this.manual.create(venueId, dto, session.user.id);
  }
  @Get()
  list(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Query() query: ListVenueReservationsDto,
    @Session() session: UserSession,
  ): Promise<ListVenueReservationsResponse> {
    return this.service.list(venueId, session.user.id, query);
  }
}
@Controller({ path: 'internal/reservations', version: '1' })
export class ReservationExpiryController {
  constructor(private readonly service: ReservationPaymentsService) {}
  @Get('expire')
  @AllowAnonymous()
  async expire(
    @Headers('authorization') authorization?: string,
  ): Promise<{ expired: number }> {
    const secret = process.env.CRON_SECRET;
    const expected = Buffer.from(`Bearer ${secret ?? ''}`);
    const actual = Buffer.from(authorization ?? '');
    if (
      !secret ||
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    )
      throw new UnauthorizedException();
    return { expired: await this.service.expire() };
  }
}
