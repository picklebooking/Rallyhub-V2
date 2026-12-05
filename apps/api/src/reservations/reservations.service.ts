import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type {
  MyReservationsResponse,
  ReservationErrorBody,
  ReservationResponse,
} from '@workspace/shared';
import { ErrorConstant } from '../constants/error-code.constant';
import { PNRHelper } from '../helper/pnr.helper';
import { OpenPlayTokenHelper } from '../helper/open-play-token.helper';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationsRepository } from './reservations.repository';
import { toReservationResponse } from './reservation.mapper';
import { ReservationEmailNotifications } from './reservation-email-notifications';

@Injectable()
export class ReservationsService {
  constructor(
    private readonly repository: ReservationsRepository,
    private readonly pnr: PNRHelper,
    private readonly token: OpenPlayTokenHelper,
    private readonly emails: ReservationEmailNotifications,
  ) {}

  async create(
    venueId: string,
    dto: CreateReservationDto,
    owner: { id: string; email: string; emailVerified: boolean },
  ): Promise<ReservationResponse> {
    if (
      process.env.EMAIL_VERIFICATION_REQUIRED === 'true' &&
      !owner.emailVerified
    ) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Verify your email before making a reservation.',
      } satisfies ReservationErrorBody);
    }
    if (dto.openPlay && dto.items.length !== 1)
      throw new BadRequestException(
        'Open Play requires one consecutive booking on one court',
      );
    for (const [index, item] of dto.items.entries()) {
      const start = +new Date(item.start);
      const end = start + item.durationHours * 3_600_000;
      if (
        dto.items
          .slice(0, index)
          .some(
            (other) =>
              other.courtId === item.courtId &&
              +new Date(other.start) < end &&
              +new Date(other.start) + other.durationHours * 3_600_000 > start,
          )
      ) {
        throw new BadRequestException({
          statusCode: 400,
          message: ErrorConstant.RESERVATION_MESSAGES.OVERLAPPING_ITEMS,
          code: 'OVERLAPPING_ITEMS',
        } satisfies ReservationErrorBody);
      }
    }
    const outcome = await this.repository.createWithBookings({
      ...dto,
      venueId,
      owner,
      reference: await this.pnr.generateUniqueRefId(),
      joinToken: dto.openPlay ? this.token.generate() : null,
      now: new Date(),
    });
    switch (outcome.kind) {
      case 'CREATED': {
        const record = await this.repository.findById(outcome.reservationId);
        await this.emails.created(record);
        return toReservationResponse(record);
      }
      case 'TOO_MANY_HOLDS':
        throw new HttpException(
          {
            statusCode: 429,
            code: 'TOO_MANY_HOLDS',
            message: ErrorConstant.RESERVATION_MESSAGES.TOO_MANY_HOLDS,
          } satisfies ReservationErrorBody,
          HttpStatus.TOO_MANY_REQUESTS,
        );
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
      case 'EQUIPMENT_UNAVAILABLE':
        throw new ConflictException({
          statusCode: 409,
          code: 'EQUIPMENT_UNAVAILABLE',
          message: ErrorConstant.RESERVATION_MESSAGES.EQUIPMENT_UNAVAILABLE,
          equipmentId: outcome.equipmentId,
        } satisfies ReservationErrorBody);
      default:
        throw new ConflictException({
          statusCode: 409,
          code: outcome.kind,
          message: ErrorConstant.RESERVATION_MESSAGES[outcome.kind],
        } satisfies ReservationErrorBody);
    }
  }

  async listMineLive(userId: string): Promise<MyReservationsResponse> {
    const records = await this.repository.listMineLive(userId, new Date());
    const reservations = records
      .map((record) => {
        const response = toReservationResponse(record);
        return {
          reference: response.reference,
          status: response.status,
          venue: {
            id: response.venue.id,
            name: response.venue.name,
            slug: response.venue.slug,
            timezone: response.venue.timezone,
          },
          items: response.items,
          equipment: response.equipment,
          total: response.total,
          holdExpiresAt: response.holdExpiresAt,
        };
      })
      .sort((left, right) => {
        const leftStart = Math.min(
          ...left.items.map((item) => +new Date(item.start)),
        );
        const rightStart = Math.min(
          ...right.items.map((item) => +new Date(item.start)),
        );
        return (
          leftStart - rightStart ||
          left.reference.localeCompare(right.reference)
        );
      });
    return { reservations };
  }
}
