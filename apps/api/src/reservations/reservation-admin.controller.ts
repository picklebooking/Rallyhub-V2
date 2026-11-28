import {
  Controller,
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
import { ReservationPaymentsService } from './reservation-payments.service';
import { ListVenueReservationsDto } from './dto/reservation-payment.dto';

@Controller({ path: 'venues/:venueId/reservations', version: '1' })
export class ReservationAdminController {
  constructor(private readonly service: ReservationPaymentsService) {}
  @Get()
  list(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Query() query: ListVenueReservationsDto,
    @Session() session: UserSession,
  ): Promise<ListVenueReservationsResponse> {
    return this.service.list(venueId, session.user.id, query.status);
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
