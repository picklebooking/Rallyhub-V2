import { IsDateString, IsDefined, Matches } from 'class-validator';
import type { VenueOpenPlayQuery } from '@workspace/shared';

export class VenueOpenPlayQueryDto implements VenueOpenPlayQuery {
  @IsDefined()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  from!: string;

  @IsDefined()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  to!: string;
}
