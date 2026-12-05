import { IsISO8601, IsOptional, Matches } from 'class-validator';
import type { PublicEquipmentQuery } from '@workspace/shared';
import { COMPLETE_INSTANT_PATTERN } from '../../court-book/dto/create-court-booking.dto';

export class PublicEquipmentQueryDto implements PublicEquipmentQuery {
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(COMPLETE_INSTANT_PATTERN)
  start?: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(COMPLETE_INSTANT_PATTERN)
  end?: string;
}
