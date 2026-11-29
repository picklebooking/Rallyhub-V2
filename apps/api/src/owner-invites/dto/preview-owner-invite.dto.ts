import { IsNotEmpty, IsString } from 'class-validator';

export class PreviewOwnerInviteDto {
  @IsString()
  @IsNotEmpty()
  token!: string;
}
