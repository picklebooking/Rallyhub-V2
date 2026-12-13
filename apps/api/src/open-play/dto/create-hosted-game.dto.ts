import { IsBoolean, IsInt, Max, Min } from 'class-validator';
import type { CreateHostedGameRequest } from '@workspace/shared';
import { ReservationItemDto } from '../../reservations/dto/create-reservation.dto';
import { MAX_OPEN_PLAY_CAPACITY } from '../open-play.rules';
export class CreateHostedGameDto
  extends ReservationItemDto
  implements CreateHostedGameRequest
{
  @IsInt() @Min(2) @Max(MAX_OPEN_PLAY_CAPACITY) capacity!: number;
  @IsBoolean() isPublic!: boolean;
}
