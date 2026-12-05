import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  IsObject,
  IsUUID,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import type {
  CreateReservationRequest,
  ReservationEquipmentRequest,
  ReservationItemRequest,
} from '@workspace/shared';
import { COMPLETE_INSTANT_PATTERN } from '../../court-book/dto/create-court-booking.dto';
import { MAX_BOOKING_DURATION_HOURS } from '../../court-book/booking-rules';
import { MAX_OPEN_PLAY_CAPACITY } from '../../open-play/open-play.rules';
import {
  EQUIPMENT_QUANTITY_MAX,
  MAX_EQUIPMENT_LINES,
} from '../../equipment/equipment.rules';

export class ReservationItemDto implements ReservationItemRequest {
  @IsUUID()
  courtId!: string;

  @IsISO8601({ strict: true })
  @Matches(COMPLETE_INSTANT_PATTERN)
  start!: string;

  @IsInt()
  @Min(1)
  @Max(MAX_BOOKING_DURATION_HOURS)
  durationHours!: number;
}

export class ReservationOpenPlayDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_OPEN_PLAY_CAPACITY)
  capacity?: number;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}

export class ReservationEquipmentDto implements ReservationEquipmentRequest {
  @IsUUID()
  equipmentId!: string;

  @IsInt()
  @Min(1)
  @Max(EQUIPMENT_QUANTITY_MAX)
  quantity!: number;
}

export class CreateReservationDto implements CreateReservationRequest {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => ReservationItemDto)
  items!: ReservationItemDto[];

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ReservationOpenPlayDto)
  openPlay?: ReservationOpenPlayDto;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_EQUIPMENT_LINES)
  @ArrayUnique((line: ReservationEquipmentDto) => line.equipmentId, {
    message: 'List each equipment item once',
  })
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => ReservationEquipmentDto)
  equipment?: ReservationEquipmentDto[];
}
