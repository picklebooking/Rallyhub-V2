import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import type { PutVenuePaymentSettingsRequest } from '@workspace/shared';

// Decimal(10,2), positive; never coerce money through floating-point numbers.
const RATE = /^(?=.*[1-9])\d{1,8}(?:\.\d{1,2})?$/;
export class PutVenuePaymentSettingsDto implements PutVenuePaymentSettingsRequest {
  @IsString()
  @Matches(RATE)
  hourlyRate!: string;

  @IsOptional()
  @IsString()
  @Matches(RATE)
  eveningRate?: string | null;

  @ValidateIf((_object: unknown, value: unknown) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(1439)
  eveningStartsAtMinute?: number;
}
export class PutVenueQrDto {
  @IsString()
  @MaxLength(512)
  key!: string;
}
