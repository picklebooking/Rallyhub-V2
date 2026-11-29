import { IsEmail } from 'class-validator';
import type { AddVenueTeamMemberRequest } from '@workspace/shared';

export class AddVenueTeamMemberDto implements AddVenueTeamMemberRequest {
  @IsEmail()
  email!: string;
}
