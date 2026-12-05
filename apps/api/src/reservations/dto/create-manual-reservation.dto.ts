import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import type { CreateManualReservationRequest } from '@workspace/shared';
import { ReservationItemDto } from './create-reservation.dto';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateManualReservationDto
  extends ReservationItemDto
  implements CreateManualReservationRequest
{
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  guestName!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(32)
  guestPhone?: string;

  @IsBoolean()
  paidAtCounter!: boolean;
}
