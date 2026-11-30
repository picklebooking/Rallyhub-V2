import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsTimeZone,
  IsUrl,
} from 'class-validator';

export class CreateVenueDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsOptional()
  @IsString()
  address?: string;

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

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  website?: string;

  // Uploaded photos are set only through /venues/:id/images; this accepts
  // external https links, never storage keys.
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  logo?: string;

  // Uploaded photos are set only through /venues/:id/images; this accepts
  // external https links, never storage keys.
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  coverImage?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
