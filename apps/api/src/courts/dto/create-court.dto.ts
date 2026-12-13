import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { CourtPlacement } from '../../generated/prisma/client';
import { VENUE_RATE_PATTERN } from '../../venues/dto/put-venue-payment-settings.dto';

export class CreateCourtDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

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
