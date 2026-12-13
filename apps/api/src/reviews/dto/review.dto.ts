import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import type { ReviewReportReason, ReviewTag } from '@workspace/shared';

export const REVIEW_TAGS: ReviewTag[] = [
  'GOOD_LIGHTING',
  'FRIENDLY_STAFF',
  'GREAT_SURFACE',
  'EASY_PARKING',
  'CLEAN_RESTROOMS',
  'GETS_CROWDED',
];

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class SaveReviewDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsArray()
  @ArrayUnique()
  @IsIn(REVIEW_TAGS, { each: true })
  tags!: ReviewTag[];

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

export class ReplyReviewDto {
  /** An empty string removes the reply. */
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  reply!: string;
}

export class ReportReviewDto {
  @IsIn(['FAKE', 'ABUSIVE', 'PERSONAL_INFO', 'CONFLICT'])
  reason!: ReviewReportReason;
}
