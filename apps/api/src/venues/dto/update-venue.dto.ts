import {
  Allow,
  IsEnum,
  IsOptional,
  IsString,
  IsTimeZone,
  IsUrl,
} from 'class-validator';
import { VenueStatus } from '../../generated/prisma/client';
import type { CourtSetting } from '../../generated/prisma/client';

export class UpdateVenueDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsEnum(VenueStatus)
  status?: VenueStatus;

  @Allow()
  address?: string | null;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  zipCode?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  @IsTimeZone()
  timezone?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @Allow()
  email?: string | null;

  @IsOptional()
  @IsString()
  website?: string;

  // Uploaded photos are set only through /venues/:id/images; this accepts
  // external https links, never storage keys.
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  logo?: string | null;

  // Uploaded photos are set only through /venues/:id/images; this accepts
  // external https links, never storage keys.
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  coverImage?: string | null;

  @Allow()
  description?: string | null;

  @Allow()
  courtSetting?: CourtSetting | null;

  @Allow()
  amenities?: string[];

  @Allow()
  latitude?: number | null;

  @Allow()
  longitude?: number | null;

  @Allow()
  facebookUrl?: string | null;

  @Allow()
  instagramUrl?: string | null;
}
