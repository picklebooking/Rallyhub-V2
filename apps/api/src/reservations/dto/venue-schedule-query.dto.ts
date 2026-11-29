import { IsDateString, IsDefined, Matches } from 'class-validator';
import type { VenueScheduleQuery } from '@workspace/shared';

export class VenueScheduleQueryDto implements VenueScheduleQuery {
  @IsDefined()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  from!: string;

  @IsDefined()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  to!: string;
}
