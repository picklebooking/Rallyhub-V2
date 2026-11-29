import {
  ReservationCreateThrottlerGuard,
  ReservationProofUploadThrottlerGuard,
  ReservationProofThrottlerGuard,
  ReservationMarkPaidThrottlerGuard,
  ReservationReceiptThrottlerGuard,
  ReservationReviewThrottlerGuard,
} from '../common/guards/reservation-throttler.guard';
import {
  Body,
  Controller,
  Post,
  Get,
  Put,
  Param,
  Header,
  UseGuards,
} from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { ReservationResponse } from '@workspace/shared';
import { MainRoute } from '../constants/routes.constant';
import { CurrentVenue } from '../common/decorators/current-venue.decorator';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationPaymentsService } from './reservation-payments.service';
import {
  AttachProofDto,
  ProofUploadUrlDto,
  RejectReservationDto,
} from './dto/reservation-payment.dto';
import type { DownloadUrlResponse, UploadUrlResponse } from '@workspace/shared';
import { ReservationsService } from './reservations.service';

@Controller({
  path: MainRoute.MAIN_ROUTE.RESERVATIONS,
  version: MainRoute.API_VERSIONS.VERSION_ONE,
})
export class ReservationsController {
  constructor(
    private readonly service: ReservationsService,
    private readonly payments: ReservationPaymentsService,
  ) {}
  @Post()
  @UseGuards(ReservationCreateThrottlerGuard)
  create(
    @CurrentVenue() venueId: string,
    @Body() dto: CreateReservationDto,
    @Session() session: UserSession,
  ): Promise<ReservationResponse> {
    return this.service.create(venueId, dto, {
      id: session.user.id,
      email: session.user.email,
      emailVerified: session.user.emailVerified,
    });
  }
  @Get(':reference')
  @Header('Cache-Control', 'private, no-store')
  get(
    @Param('reference') reference: string,
    @Session() session: UserSession,
  ): Promise<ReservationResponse> {
    return this.payments.get(reference, session.user.id);
  }
  @Post(':reference/mark-paid')
  @UseGuards(ReservationMarkPaidThrottlerGuard)
  markPaid(
    @Param('reference') reference: string,
    @Session() session: UserSession,
  ): Promise<ReservationResponse> {
    return this.payments.markPaid(reference, session.user.id);
  }
  @Put(':reference/proof')
  @UseGuards(ReservationProofThrottlerGuard)
  proof(
    @Param('reference') reference: string,
    @Body() dto: AttachProofDto,
    @Session() session: UserSession,
  ): Promise<ReservationResponse> {
    return this.payments.attachProof(reference, session.user.id, dto);
  }
  @Post(':reference/proof/upload-url')
  @UseGuards(ReservationProofUploadThrottlerGuard)
  uploadUrl(
    @Param('reference') reference: string,
    @Body() dto: ProofUploadUrlDto,
    @Session() session: UserSession,
  ): Promise<UploadUrlResponse> {
    return this.payments.uploadUrl(reference, session.user.id, dto);
  }
  @Get(':reference/proof/receipt-url')
  @UseGuards(ReservationReceiptThrottlerGuard)
  @Header('Cache-Control', 'private, no-store')
  receiptUrl(
    @Param('reference') reference: string,
    @Session() session: UserSession,
  ): Promise<DownloadUrlResponse> {
    return this.payments.receiptUrl(reference, session.user.id);
  }
  @Post(':reference/confirm')
  @UseGuards(ReservationReviewThrottlerGuard)
  confirm(
    @Param('reference') reference: string,
    @Session() session: UserSession,
  ): Promise<ReservationResponse> {
    return this.payments.resolve(reference, session.user.id, 'confirm');
  }
  @Post(':reference/reject')
  @UseGuards(ReservationReviewThrottlerGuard)
  reject(
    @Param('reference') reference: string,
    @Body() dto: RejectReservationDto,
    @Session() session: UserSession,
  ): Promise<ReservationResponse> {
    return this.payments.resolve(
      reference,
      session.user.id,
      'reject',
      dto.reason,
    );
  }
}
