import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type {
  AttachProofRequest,
  ProofUploadUrlRequest,
  RejectReservationRequest,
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
export class ListVenueReservationsDto {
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
}
