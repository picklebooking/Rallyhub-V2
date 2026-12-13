import { IsBoolean } from 'class-validator';

export class SetVenueRequestHandledDto {
  @IsBoolean()
  handled!: boolean;
}
