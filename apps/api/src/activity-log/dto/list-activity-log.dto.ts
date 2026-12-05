import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import type { ActivityCategory, ListActivityLogQuery } from '@workspace/shared';
import { ACTIVITY_ACTIONS } from '../activity-log.actions';

const CATEGORIES: ActivityCategory[] = [
  'BOOKINGS',
  'PAYMENTS',
  'TEAM',
  'VENUE',
  'OPEN_PLAY',
  'SYSTEM',
];

export class ListActivityLogDto implements ListActivityLogQuery {
  @IsOptional()
  @IsUUID()
  venueId?: string;

  // Better Auth user ids are 32-char alphanumeric strings, not UUIDs.
  @IsOptional()
  @IsString()
  @MaxLength(64)
  actorId?: string;

  @IsOptional()
  @IsIn(Object.values(ACTIVITY_ACTIONS))
  action?: string;

  @IsOptional()
  @IsIn(CATEGORIES)
  category?: ActivityCategory;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  entityType?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;

  @IsOptional()
  @Matches(/^\d{1,18}$/)
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Transform(
    ({ value }: { value: unknown }) => value === 'true' || value === true,
  )
  @IsBoolean()
  includeArchived?: boolean;
}
