import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsDefined,
  Matches,
  IsOptional,
  IsBoolean,
} from 'class-validator';
import type { VenueScheduleQuery } from '@workspace/shared';

export class VenueScheduleQueryDto implements VenueScheduleQuery {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  includeCancelled?: boolean;

  @IsDefined()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  from!: string;

  @IsDefined()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  to!: string;
}
