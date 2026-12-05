import { Transform } from 'class-transformer';
import {
  IsBoolean,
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
  SaveEquipmentRequest,
  SetEquipmentActiveRequest,
  SetEquipmentRentalRequest,
} from '@workspace/shared';
import {
  EQUIPMENT_DESCRIPTION_MAX,
  EQUIPMENT_NAME_MAX,
  EQUIPMENT_PRICE_PATTERN,
  EQUIPMENT_QUANTITY_MAX,
  normalizeEquipmentName,
} from '../equipment.rules';

const trimmed = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class SaveEquipmentDto implements SaveEquipmentRequest {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeEquipmentName(value) : value,
  )
  @IsString()
  @MinLength(1, { message: 'Enter a name' })
  @MaxLength(EQUIPMENT_NAME_MAX)
  name!: string;

  @IsOptional()
  @Transform(trimmed)
  @IsString()
  @MaxLength(EQUIPMENT_DESCRIPTION_MAX)
  description?: string | null;

  @IsString()
  @Matches(EQUIPMENT_PRICE_PATTERN, {
    message: 'Enter a price of 0 or more with up to 2 decimals',
  })
  price!: string;

  @IsInt({ message: 'Enter a whole number of units' })
  @Min(0)
  @Max(EQUIPMENT_QUANTITY_MAX)
  quantity!: number;

  @IsBoolean()
  isActive!: boolean;
}

export class SetEquipmentActiveDto implements SetEquipmentActiveRequest {
  @IsBoolean()
  isActive!: boolean;
}

export class SetEquipmentRentalDto implements SetEquipmentRentalRequest {
  @IsBoolean()
  enabled!: boolean;
}
