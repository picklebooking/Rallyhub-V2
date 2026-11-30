import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import type {
  SaveVenueClosureRequest,
  VenueClosureReason,
  VenueClosureScope,
} from '@workspace/shared';

const scopes: VenueClosureScope[] = ['VENUE', 'COURTS'];
const reasons: VenueClosureReason[] = [
  'MAINTENANCE',
  'WEATHER',
  'PRIVATE_EVENT',
  'HOLIDAY',
  'OTHER',
];

export class SaveVenueClosureDto implements SaveVenueClosureRequest {
  @IsIn(scopes)
  scope!: VenueClosureScope;

  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  courtIds!: string[];

  @IsIn(reasons)
  reason!: VenueClosureReason;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  localDate!: string;

  @IsBoolean()
  allDay!: boolean;

  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):(00|30)$/)
  startTime?: string | null;

  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):(00|30)$|^24:00$/)
  endTime?: string | null;
}
