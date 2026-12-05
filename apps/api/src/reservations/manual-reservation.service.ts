import { ActivityLogService } from '../activity-log/activity-log.service';
import { manualReservationActivity } from './reservation-audit.builders';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  ReservationResponse,
  ReservationErrorBody,
} from '@workspace/shared';
import { ErrorConstant } from '../constants/error-code.constant';
import { PNRHelper } from '../helper/pnr.helper';
import { CreateManualReservationDto } from './dto/create-manual-reservation.dto';
import { ReservationAccessService } from './reservation-access.service';
import { ReservationsRepository } from './reservations.repository';
import { toReservationResponse } from './reservation.mapper';

@Injectable()
export class ManualReservationService {
  constructor(
    private readonly repository: ReservationsRepository,
    private readonly access: ReservationAccessService,
    private readonly pnr: PNRHelper,
    private readonly activity: ActivityLogService,
  ) {}
  async create(
    venueId: string,
    dto: CreateManualReservationDto,
    actorId: string,
  ): Promise<ReservationResponse> {
    const venue = await this.repository.findVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    await this.access.assertManager(actorId, venue.tenantId, venue.id);
    const actor = await this.activity.resolveActor(actorId, venue.tenantId);
    const outcome = await this.repository.createManual(
      {
        ...dto,
        venueId,
        actorId,
        guestPhone: dto.guestPhone ?? null,
        reference: await this.pnr.generateUniqueRefId(),
        now: new Date(),
      },
      ({ record }) => manualReservationActivity(record),
      actor,
    );
    switch (outcome.kind) {
      case 'CREATED': {
        const record = await this.repository.findById(outcome.reservationId);
        return toReservationResponse(record);
      }
      case 'VENUE_NOT_READY':
        // Manual bookings need a price, not the player payment QR.
        throw new ConflictException({
          statusCode: 409,
          code: 'VENUE_NOT_READY',
          message: 'Set an hourly rate before adding bookings.',
        } satisfies ReservationErrorBody);
      case 'RULE_VIOLATION':
        throw new BadRequestException({
          statusCode: 400,
          code: 'RULE_VIOLATION',
          message: ErrorConstant.BOOKING_MESSAGES[outcome.code],
          courtId: outcome.courtId,
        } satisfies ReservationErrorBody);
      case 'COURT_NOT_BOOKABLE':
        throw new ConflictException({
          statusCode: 409,
          code: 'RULE_VIOLATION',
          message: ErrorConstant.BOOKING_MESSAGES.COURT_NOT_BOOKABLE,
          courtId: outcome.courtId,
        } satisfies ReservationErrorBody);
      case 'SLOT_TAKEN':
        throw new ConflictException({
          statusCode: 409,
          code: 'SLOT_TAKEN',
          message: ErrorConstant.BOOKING_MESSAGES.COURT_UNAVAILABLE,
          courtId: outcome.courtId,
          start: outcome.start,
        } satisfies ReservationErrorBody);
      default:
        throw new ConflictException({
          statusCode: 409,
          code: outcome.kind,
          message: ErrorConstant.RESERVATION_MESSAGES[outcome.kind],
        } satisfies ReservationErrorBody);
    }
  }
}
