import { BadRequestException, Injectable } from '@nestjs/common';
import { ErrorConstant } from '../constants/error-code.constant';
import { CreateBookingResponse } from '../models/create-booking.model';
import { ReservationsService } from '../reservations/reservations.service';
import { CreateCourtBookingDto } from './dto/create-court-booking.dto';

/** Compatibility adapter: the old endpoint follows the same payment and lock rules. */
@Injectable()
export class CourtBookService {
  constructor(private readonly reservations: ReservationsService) {}

  async createBookingRoute(
    venueId: string,
    payload: CreateCourtBookingDto,
    owner: { id: string; email: string; emailVerified: boolean },
  ): Promise<CreateBookingResponse> {
    if (
      !payload.isOpenPlay &&
      (payload.openPlayCapacity !== undefined ||
        payload.isOpenPlayPublic === true)
    ) {
      throw new BadRequestException(
        ErrorConstant.OPEN_PLAY_MESSAGES.INVALID_PRIVATE_OPTIONS,
      );
    }
    const reservation = await this.reservations.create(
      venueId,
      {
        items: [
          {
            courtId: payload.courtId,
            start: payload.date,
            durationHours: payload.rentDuration,
          },
        ],
        ...(payload.isOpenPlay
          ? {
              openPlay: {
                capacity: payload.openPlayCapacity,
                isPublic: payload.isOpenPlayPublic,
              },
            }
          : {}),
      },
      owner,
    );
    return new CreateBookingResponse(
      201,
      ErrorConstant.HTTP_STATUS_MESSAGES[201],
      reservation.reference,
      undefined,
      undefined,
      reservation.openPlay?.bookingId,
      reservation.openPlay?.joinToken,
    );
  }
}
