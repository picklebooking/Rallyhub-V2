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
export const VENUE_RATE_PATTERN = /^(?=.*[1-9])\d{1,8}(?:\.\d{1,2})?$/;
export class PutVenuePaymentSettingsDto implements PutVenuePaymentSettingsRequest {
  @IsString()
  @Matches(VENUE_RATE_PATTERN)
  hourlyRate!: string;

  @IsOptional()
  @IsString()
  @Matches(VENUE_RATE_PATTERN)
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
