import { Type } from 'class-transformer';
import {
  Allow,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

// The DTOs check shapes and types only. Ranges, formats and cross-field rules
// live in normalizeRedeemInput so they return the INVALID_INPUT error shape.
export class RedeemOwnerInviteHoursDto {
  @IsString()
  opensAt!: string;

  @IsString()
  closesAt!: string;
}

export class RedeemOwnerInviteRatesDto {
  @IsString()
  hourlyRate!: string;

  @IsOptional()
  @IsString()
  eveningRate?: string | null;

  @IsOptional()
  @IsInt()
  eveningStartsAtMinute?: number;
}

export class RedeemOwnerInviteDto {
  @IsString()
  @IsNotEmpty()
  token!: string;

  @IsString()
  @IsNotEmpty()
  businessName!: string;

  @IsString()
  @IsNotEmpty()
  venueName!: string;

  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsOptional()
  @IsString()
  city?: string;

  // These values are validated together by normalizeRedeemInput to preserve
  // the endpoint's stable INVALID_INPUT response envelope.
  @Allow()
  address?: unknown;

  @Allow()
  email?: unknown;

  @Allow()
  description?: unknown;

  @Allow()
  courtSetting?: unknown;

  @Allow()
  amenities?: unknown;

  @Allow()
  latitude?: unknown;

  @Allow()
  longitude?: unknown;

  @Allow()
  facebookUrl?: unknown;

  @Allow()
  instagramUrl?: unknown;

  @Allow()
  termsAccepted?: unknown;

  @Allow()
  operatingDays?: unknown;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsInt()
  courtCount?: number;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => RedeemOwnerInviteHoursDto)
  hours?: RedeemOwnerInviteHoursDto;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => RedeemOwnerInviteRatesDto)
  rates?: RedeemOwnerInviteRatesDto;

  @IsOptional()
  @IsString()
  paymentMode?: string;
}
