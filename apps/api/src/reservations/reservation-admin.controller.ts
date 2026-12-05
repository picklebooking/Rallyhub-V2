import type { Response } from 'express';
import {
  Controller,
  Body,
  Post,
  Res,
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
import {
  ExportVenueReservationsDto,
  ListVenueReservationsDto,
} from './dto/reservation-payment.dto';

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
  @Get('export')
  async exportCsv(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Query() query: ExportVenueReservationsDto,
    @Session() session: UserSession,
    @Res({ passthrough: true }) response: Response,
  ): Promise<string> {
    const result = await this.service.exportCsv(
      venueId,
      session.user.id,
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
