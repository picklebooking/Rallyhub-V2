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

/** An empty or whitespace-only value counts as not given, so it is stored as null. */
const blankToUndefined = ({ value }: { value: unknown }): unknown => {
  const trimmed = trim({ value });
  return trimmed === '' ? undefined : trimmed;
};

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
  @Transform(blankToUndefined)
  @IsString()
  @MaxLength(32)
  guestPhone?: string;

  @IsBoolean()
  paidAtCounter!: boolean;
}
