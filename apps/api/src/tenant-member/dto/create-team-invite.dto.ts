import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import type { CreateTeamInviteRequest } from '@workspace/shared';
export class CreateTeamInviteDto implements CreateTeamInviteRequest {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;
  @IsIn(['OWNER', 'STAFF']) role!: 'OWNER' | 'STAFF';
}
export class TeamInviteTokenDto {
  @IsString() @MinLength(1) @MaxLength(200) token!: string;
}
