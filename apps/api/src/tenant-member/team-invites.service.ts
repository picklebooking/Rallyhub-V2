import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { CreateTeamInviteResponse, TeamRole } from '@workspace/shared';
import { TeamInvitesRepository } from './team-invites.repository';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { MailService } from '../mail/mail.service';
import { teamInviteEmail } from '../mail/templates/team-invite-email';
@Injectable()
export class TeamInvitesService {
  private readonly logger = new Logger(TeamInvitesService.name);
  constructor(
    private readonly repository: TeamInvitesRepository,
    private readonly activity: ActivityLogService,
    private readonly mail: MailService,
  ) {}
  private async venue(venueId: string) {
    const venue = await this.repository.findVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    return venue;
  }
  async list(venueId: string, userId: string) {
    const v = await this.venue(venueId);
    return this.repository.list(v.tenantId, venueId, userId);
  }
  async create(
    venueId: string,
    userId: string,
    email: string,
    role: TeamRole,
    resendId?: string,
  ): Promise<CreateTeamInviteResponse> {
    const venue = await this.venue(venueId);
    const actor = await this.activity.resolveActor(userId, venue.tenantId);
    const result = await this.repository.create(
      venue.tenantId,
      venueId,
      actor,
      email,
      role,
      resendId,
    );
    let emailSent = false;
    try {
      const url = new URL(
        `/team-invite/${result.token}`,
        process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
      ).toString();
      emailSent =
        (
          await this.mail.send({
            to: result.invite.email,
            ...teamInviteEmail({ ...result, role: result.invite.role, url }),
            sensitive: true,
          })
        ).status === 'sent';
    } catch {
      this.logger.warn('Team invitation email failed.');
    }
    return { invite: result.invite, token: result.token, emailSent };
  }
  async revoke(venueId: string, userId: string, id: string): Promise<void> {
    const v = await this.venue(venueId);
    await this.repository.revoke(
      v.tenantId,
      venueId,
      id,
      await this.activity.resolveActor(userId, v.tenantId),
    );
  }
  preview(token: string) {
    return this.repository.preview(token);
  }
  accept(token: string, user: { id: string; email: string; name: string }) {
    return this.repository.accept(token, user);
  }
}
