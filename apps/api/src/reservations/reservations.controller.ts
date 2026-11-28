import { Body, Controller, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { ReservationResponse } from '@workspace/shared';
import { MainRoute } from '../constants/routes.constant';
import { CurrentVenue } from '../common/decorators/current-venue.decorator';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationsService } from './reservations.service';

@Controller({
  path: MainRoute.MAIN_ROUTE.RESERVATIONS,
  version: MainRoute.API_VERSIONS.VERSION_ONE,
})
export class ReservationsController {
  constructor(private readonly service: ReservationsService) {}
  @Post()
  create(
    @CurrentVenue() venueId: string,
    @Body() dto: CreateReservationDto,
    @Session() session: UserSession,
  ): Promise<ReservationResponse> {
    return this.service.create(venueId, dto, {
      id: session.user.id,
      email: session.user.email,
    });
  }
}
