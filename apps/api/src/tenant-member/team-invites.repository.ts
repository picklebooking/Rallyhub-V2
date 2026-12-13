import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  TeamInviteSummary,
  TeamRole,
  PreviewTeamInviteResponse,
} from '@workspace/shared';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, type TeamInvite } from '../generated/prisma/client';
import {
  INTERACTIVE_TX_OPTIONS,
  isRetryableTransactionError,
} from '../prisma/interactive-transaction';
import { ActivityLogService } from '../activity-log/activity-log.service';
import type { ActivityActor } from '../activity-log/activity-log.types';
import {
  generateInviteToken,
  hashInviteToken,
} from '../owner-invites/owner-invite.rules';
import {
  TEAM_INVITE_LIFETIME_MS,
  normalizedTeamEmail,
  teamInviteState,
} from './team-invite.rules';
const summary = (i: TeamInvite): TeamInviteSummary => ({
  id: i.id,
  email: i.email,
  role: i.role,
  createdAt: i.createdAt.toISOString(),
  expiresAt: i.expiresAt.toISOString(),
  expired: i.expiresAt <= new Date(),
});
@Injectable()
export class TeamInvitesRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}
  findVenue(id: string) {
    return this.prisma.db.venue.findUnique({
      where: { id },
      select: { id: true, tenantId: true, name: true },
    });
  }
  private async withTenantLock<T>(
    tenantId: string,
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.db.$transaction(async (tx) => {
        const lock = await tx.tenant.updateMany({
          where: { id: tenantId },
          data: { updatedAt: new Date() },
        });
        if (!lock.count) throw new NotFoundException('Business not found');
        return work(tx);
      }, INTERACTIVE_TX_OPTIONS);
    } catch (e) {
      if (
        isRetryableTransactionError(e) ||
        (e instanceof Prisma.PrismaClientKnownRequestError &&
          e.code === 'P2002')
      )
        throw new ConflictException('Team changed. Refresh and try again.');
      throw e;
    }
  }
  private async assertOwner(
    db: Pick<Prisma.TransactionClient, 'tenantMember'>,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    if (
      !(await db.tenantMember.findFirst({
        where: {
          tenantId,
          userId,
          venueId: null,
          role: 'OWNER',
          isActive: true,
        },
        select: { id: true },
      }))
    )
      throw new ForbiddenException(
        'Only business owners can manage invitations.',
      );
  }
  async list(
    tenantId: string,
    venueId: string,
    ownerId: string,
  ): Promise<{ invites: TeamInviteSummary[] }> {
    await this.assertOwner(this.prisma.db, tenantId, ownerId);
    const rows = await this.prisma.db.teamInvite.findMany({
      where: { tenantId, venueId, acceptedAt: null, revokedAt: null },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
    return { invites: rows.map(summary) };
  }
  async create(
    tenantId: string,
    venueId: string,
    actor: ActivityActor,
    email: string,
    role: TeamRole,
    resendId?: string,
  ) {
    return this.withTenantLock(tenantId, async (tx) => {
      await this.assertOwner(tx, tenantId, actor.userId ?? '');
      const venue = await tx.venue.findFirst({
        where: { id: venueId, tenantId },
        include: { tenant: { select: { name: true } } },
      });
      if (!venue) throw new NotFoundException('Venue not found');
      if (venue.status === 'INACTIVE')
        throw new ConflictException('This venue is closed.');
      if (resendId) {
        const old = await tx.teamInvite.findFirst({
          where: {
            id: resendId,
            tenantId,
            venueId,
            acceptedAt: null,
            revokedAt: null,
          },
        });
        if (!old) throw new NotFoundException('Pending invite not found');
        email = old.email;
        role = old.role;
      }
      email = normalizedTeamEmail(email);
      const user = await tx.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (
        user &&
        (await tx.tenantMember.findFirst({
          where: {
            tenantId,
            userId: user.id,
            isActive: true,
            OR: [{ venueId: null }, { venueId }],
          },
        }))
      )
        throw new ConflictException(
          'This person is already a member of this venue.',
        );
      const now = new Date();
      await tx.teamInvite.updateMany({
        where: { tenantId, venueId, email, acceptedAt: null, revokedAt: null },
        data: { revokedAt: now },
      });
      const { token, tokenHash } = generateInviteToken();
      const invite = await tx.teamInvite.create({
        data: {
          tenantId,
          venueId,
          email,
          role,
          tokenHash,
          invitedById: actor.userId,
          expiresAt: new Date(+now + TEAM_INVITE_LIFETIME_MS),
        },
      });
      await this.activity.record(tx, actor, {
        tenantId,
        venueId,
        action: 'TEAM_INVITE_CREATED',
        entityType: 'TeamInvite',
        entityId: invite.id,
        entityLabel: email,
        summary: resendId
          ? 'Team invitation resent'
          : 'Team invitation created',
        after: { email, role, expiresAt: invite.expiresAt.toISOString() },
        metadata: { venueName: venue.name, venueTimezone: venue.timezone },
      });
      return {
        invite: summary(invite),
        token,
        venueName: venue.name,
        businessName: venue.tenant.name,
      };
    });
  }
  async revoke(
    tenantId: string,
    venueId: string,
    id: string,
    actor: ActivityActor,
  ): Promise<void> {
    await this.withTenantLock(tenantId, async (tx) => {
      await this.assertOwner(tx, tenantId, actor.userId ?? '');
      const invite = await tx.teamInvite.findFirst({
        where: { id, tenantId, venueId, acceptedAt: null, revokedAt: null },
      });
      if (!invite) throw new NotFoundException('Pending invite not found');
      await tx.teamInvite.update({
        where: { id, tenantId, venueId },
        data: { revokedAt: new Date() },
      });
      await this.activity.record(tx, actor, {
        tenantId,
        venueId,
        action: 'TEAM_INVITE_REVOKED',
        entityType: 'TeamInvite',
        entityId: id,
        summary: 'Team invitation revoked',
        before: { email: invite.email, role: invite.role },
      });
    });
  }
  async preview(token: string): Promise<PreviewTeamInviteResponse> {
    const row = await this.prisma.db.teamInvite.findUnique({
      where: { tokenHash: hashInviteToken(token) },
      include: {
        venue: { select: { name: true, tenant: { select: { name: true } } } },
      },
    });
    return row
      ? {
          status: teamInviteState(row, new Date()),
          venueName: row.venue.name,
          businessName: row.venue.tenant.name,
          email: row.email,
          role: row.role,
        }
      : { status: 'INVALID' };
  }
  async accept(
    token: string,
    user: { id: string; email: string; name: string },
  ): Promise<{ venueId: string }> {
    const tokenHash = hashInviteToken(token);
    const initial = await this.prisma.db.teamInvite.findUnique({
      where: { tokenHash },
      select: { tenantId: true },
    });
    if (!initial) throw new ConflictException('Invitation is invalid.');
    return this.withTenantLock(initial.tenantId, async (tx) => {
      const row = await tx.teamInvite.findFirst({
        where: { tokenHash, tenantId: initial.tenantId },
        include: { venue: { select: { status: true } } },
      });
      if (
        !row ||
        teamInviteState(row, new Date()) !== 'OPEN' ||
        row.venue.status === 'INACTIVE'
      )
        throw new ConflictException('Invitation is no longer available.');
      if (normalizedTeamEmail(user.email) !== row.email)
        throw new ForbiddenException('Sign in with the invited email address.');
      if (
        !row.invitedById ||
        !(await tx.tenantMember.findFirst({
          where: {
            tenantId: row.tenantId,
            userId: row.invitedById,
            role: 'OWNER',
            venueId: null,
            isActive: true,
          },
        }))
      )
        throw new ConflictException('The inviter is no longer an owner.');
      const existing = await tx.tenantMember.findFirst({
        where: {
          tenantId: row.tenantId,
          userId: user.id,
          isActive: true,
          OR: [{ venueId: null }, { venueId: row.venueId }],
        },
      });
      if (!existing) {
        const venueId = row.role === 'OWNER' ? null : row.venueId;
        const destination = await tx.tenantMember.findFirst({
          where: { tenantId: row.tenantId, userId: user.id, venueId },
        });
        if (destination)
          await tx.tenantMember.update({
            where: { id: destination.id, tenantId: row.tenantId },
            data: { isActive: true, role: row.role },
          });
        else
          await tx.tenantMember.create({
            data: {
              tenantId: row.tenantId,
              venueId,
              userId: user.id,
              role: row.role,
            },
          });
        if (row.role === 'OWNER')
          await tx.tenantMember.updateMany({
            where: {
              tenantId: row.tenantId,
              userId: user.id,
              venueId: { not: null },
            },
            data: { isActive: false },
          });
      }
      await tx.teamInvite.update({
        where: {
          id: row.id,
          tenantId: row.tenantId,
          acceptedAt: null,
          revokedAt: null,
        },
        data: { acceptedAt: new Date() },
      });
      await this.activity.record(
        tx,
        { userId: user.id, name: user.name, email: user.email, role: row.role },
        {
          tenantId: row.tenantId,
          venueId: row.venueId,
          action: 'TEAM_INVITE_ACCEPTED',
          entityType: 'TeamInvite',
          entityId: row.id,
          summary: 'Team invitation accepted',
          after: { email: row.email, role: row.role },
        },
      );
      return { venueId: row.venueId };
    });
  }
}
