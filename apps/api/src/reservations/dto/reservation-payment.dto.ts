import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsBoolean,
  IsUUID,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type {
  AttachProofRequest,
  ProofUploadUrlRequest,
  RejectReservationRequest,
  ListVenueReservationsQuery,
} from '@workspace/shared';
import { IMAGE_TYPES, MAX_PROOF_BYTES } from '../../storage/storage.rules';

export class AttachProofDto implements AttachProofRequest {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(4)
  @MaxLength(64)
  referenceNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  receiptKey?: string;
}
export class ProofUploadUrlDto implements ProofUploadUrlRequest {
  @IsIn(IMAGE_TYPES)
  contentType!: ProofUploadUrlRequest['contentType'];
  @IsInt()
  @Min(1)
  @Max(MAX_PROOF_BYTES)
  sizeBytes!: number;
}
export class RejectReservationDto implements RejectReservationRequest {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}
export class ExportVenueReservationsDto implements Omit<
  ListVenueReservationsQuery,
  'page' | 'pageSize'
> {
  @IsOptional()
  @IsUUID()
  courtId?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  completed?: boolean;

  @IsOptional()
  @IsIn([
    'AWAITING_PAYMENT',
    'PAYMENT_SUBMITTED',
    'CONFIRMED',
    'CANCELLED',
    'EXPIRED',
  ])
  status?:
    | 'AWAITING_PAYMENT'
    | 'PAYMENT_SUBMITTED'
    | 'CONFIRMED'
    | 'CANCELLED'
    | 'EXPIRED';

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  to?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  q?: string;
}

export class ListVenueReservationsDto
  extends ExportVenueReservationsDto
  implements ListVenueReservationsQuery
{
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
