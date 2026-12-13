import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { CourtPlacement, CourtStatus } from '../../generated/prisma/client';
import { VENUE_RATE_PATTERN } from '../../venues/dto/put-venue-payment-settings.dto';

export class UpdateCourtDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(CourtStatus)
  status?: CourtStatus;

  @IsOptional()
  @IsEnum(CourtPlacement)
  placement?: CourtPlacement | null;

  @IsOptional()
  @IsBoolean()
  isPremium?: boolean;

  @IsOptional()
  @Matches(VENUE_RATE_PATTERN)
  hourlyRate?: string | null;

  @IsOptional()
  @Matches(VENUE_RATE_PATTERN)
  eveningRate?: string | null;
}
