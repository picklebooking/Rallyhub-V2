import { ActivityLogService } from '../activity-log/activity-log.service';
import { truncateText } from '../activity-log/activity-log.redact';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateOwnerInviteRequest,
  CreateOwnerInviteResponse,
  ListOwnerInvitesResponse,
  OwnerInviteErrorCode,
  PreviewOwnerInviteResponse,
  RedeemOwnerInviteResponse,
} from '@workspace/shared';
import { AuthorizationService } from '../authorization/authorization.service';
import {
  emailAllowed,
  generateInviteToken,
  hashInviteToken,
  inviteStatus,
  normalizeRedeemInput,
  type RedeemInput,
} from './owner-invite.rules';
import {
  OwnerInvitesRepository,
  type OwnerInviteListRecord,
  type OwnerInviteStateRecord,
} from './owner-invites.repository';

const DEFAULT_EXPIRY_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class OwnerInvitesService {
  private readonly logger = new Logger(OwnerInvitesService.name);

  constructor(
    private readonly repository: OwnerInvitesRepository,
    private readonly authorization: AuthorizationService,
    private readonly activity: ActivityLogService,
  ) {}

  async create(
    actorId: string,
    input: CreateOwnerInviteRequest,
  ): Promise<CreateOwnerInviteResponse> {
    await this.authorization.assertPlatformAdmin(actorId);
    const { token, tokenHash } = generateInviteToken();
    const expiresAt = new Date(
      Date.now() + (input.expiresInDays ?? DEFAULT_EXPIRY_DAYS) * DAY_MS,
    );
    const actor = await this.activity.resolveActor(actorId, null);
    const invite = await this.repository.create(
      {
        tokenHash,
        email: input.email?.trim().toLowerCase() || null,
        note: input.note?.trim() || null,
        createdById: actorId,
        expiresAt,
      },
      actor,
      (row) => ({
        tenantId: null,
        action: 'OWNER_INVITE_CREATED',
        entityType: 'OwnerInvite',
        entityId: row.id,
        summary: 'Owner invite created',
        after: {
          email: row.email,
          note: truncateText(row.note),
          expiresAt: row.expiresAt.toISOString(),
        },
      }),
    );
    this.logger.log(`Owner invite ${invite.id} created by actor ${actorId}.`);
    return {
      id: invite.id,
      token,
      path: `/onboard?invite=${token}`,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async list(actorId: string): Promise<ListOwnerInvitesResponse> {
    await this.authorization.assertPlatformAdmin(actorId);
    const now = new Date();
    const rows = await this.repository.list();
    return { invites: rows.map((row) => this.toSummary(row, now)) };
  }

  async preview(token: string): Promise<PreviewOwnerInviteResponse> {
    const invite = await this.repository.findByTokenHash(
      hashInviteToken(token),
    );
    if (!invite)
      throw this.inviteNotFound(
        'INVITE_INVALID',
        'This invite link is invalid.',
      );
    this.assertUsable(invite, new Date());
    return { emailLocked: invite.email !== null };
  }

  async redeem(
    actor: { id: string; email: string; name: string },
    // Wider than RedeemOwnerInviteRequest: the DTO only checks types, so
    // paymentMode arrives as any string until normalizeRedeemInput narrows it.
    request: RedeemInput & { token: string },
  ): Promise<RedeemOwnerInviteResponse> {
    const normalized = normalizeRedeemInput(request);
    if (!normalized.ok)
      throw new BadRequestException({
        statusCode: 400,
        code: 'INVALID_INPUT',
        message: normalized.error,
      });

    const tokenHash = hashInviteToken(request.token);
    const email = actor.email.trim().toLowerCase();
    const invite = await this.repository.findByTokenHash(tokenHash);
    if (!invite)
      throw this.inviteNotFound(
        'INVITE_INVALID',
        'This invite link is invalid.',
      );
    this.assertUsable(invite, new Date());
    if (!emailAllowed(invite.email, email))
      throw new ForbiddenException({
        statusCode: 403,
        code: 'INVITE_EMAIL_MISMATCH',
        message: 'This invite is linked to a different email address.',
      });

    const auditActor = await this.activity.resolveActor(actor.id, null);
    if (auditActor.role !== 'PLATFORM_ADMIN') auditActor.role = 'OWNER';
    try {
      const outcome = await this.repository.redeem(
        {
          tokenHash,
          now: new Date(),
          actor: { ...actor, email },
          input: normalized.value,
        },
        auditActor,
        ({ tenantId, venue, courts }) => ({
          tenantId,
          venueId: venue.id,
          action: 'OWNER_INVITE_REDEEMED',
          entityType: 'OwnerInvite',
          entityId: invite.id,
          summary: 'Owner invite redeemed',
          after: {
            tenantId,
            tenantName: normalized.value.businessName,
            venueId: venue.id,
            venueName: venue.name,
            courts,
          },
          metadata: {
            venueName: venue.name,
            venueTimezone: normalized.value.timezone,
          },
        }),
      );
      if (outcome.kind === 'BUSY') {
        throw new ConflictException({
          statusCode: 409,
          code: 'BUSY',
          message: 'The invite is busy. Please try again.',
        });
      }
      if (outcome.kind === 'REDEEMED') {
        this.logger.log(
          `Owner invite ${invite.id} redeemed by actor ${actor.id} for tenant ${outcome.response.tenantId}.`,
        );
        return outcome.response;
      }

      const current = await this.repository.findByTokenHash(tokenHash);
      if (!current)
        throw this.inviteNotFound(
          'INVITE_INVALID',
          'This invite link is invalid.',
        );
      this.assertUsable(current, new Date());
      if (!emailAllowed(current.email, email))
        throw new ForbiddenException({
          statusCode: 403,
          code: 'INVITE_EMAIL_MISMATCH',
          message: 'This invite is linked to a different email address.',
        });
      throw this.inviteGone(
        'INVITE_USED',
        'This invite has already been used.',
      );
    } catch (error: unknown) {
      if (this.isVenueSlugConflict(error))
        throw new ConflictException({
          statusCode: 409,
          code: 'SLUG_TAKEN',
          message: 'That venue URL is already in use.',
        });
      throw error;
    }
  }

  async revoke(actorId: string, id: string): Promise<void> {
    await this.authorization.assertPlatformAdmin(actorId);
    const invite = await this.repository.findState(id);
    if (!invite) throw new NotFoundException('Owner invite not found.');
    this.assertRevocable(invite, new Date());

    const actor = await this.activity.resolveActor(actorId, null);
    const changed = await this.repository.revoke(
      id,
      new Date(),
      actor,
      (row) => ({
        tenantId: null,
        action: 'OWNER_INVITE_REVOKED',
        entityType: 'OwnerInvite',
        entityId: row.id,
        summary: 'Owner invite revoked',
        before: { revokedAt: null },
        after: { revokedAt: row.revokedAt.toISOString() },
      }),
    );
    if (changed !== 1) {
      const current = await this.repository.findState(id);
      if (!current) throw new NotFoundException('Owner invite not found.');
      this.assertRevocable(current, new Date());
      throw this.inviteConflict(
        'INVITE_REVOKED',
        'Owner invite is no longer unused.',
      );
    }
    this.logger.log(`Owner invite ${id} revoked by actor ${actorId}.`);
  }

  private toSummary(
    row: OwnerInviteListRecord,
    now: Date,
  ): ListOwnerInvitesResponse['invites'][number] {
    return {
      id: row.id,
      email: row.email,
      note: row.note,
      status: inviteStatus(row, now),
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      redeemedAt: row.redeemedAt?.toISOString() ?? null,
      createdBy: row.createdBy,
      tenant: row.tenant,
    };
  }

  private assertRevocable(invite: OwnerInviteStateRecord, now: Date): void {
    const status = inviteStatus(invite, now);
    if (status === 'REDEEMED')
      throw this.inviteConflict(
        'INVITE_USED',
        'Redeemed invites cannot be revoked.',
      );
    if (status === 'REVOKED')
      throw this.inviteConflict(
        'INVITE_REVOKED',
        'Owner invite is already revoked.',
      );
    if (status === 'EXPIRED')
      throw this.inviteConflict(
        'INVITE_EXPIRED',
        'Expired invites cannot be revoked.',
      );
  }

  private assertUsable(
    invite: OwnerInviteStateRecord,
    now: Date,
  ): asserts invite is OwnerInviteStateRecord {
    const status = inviteStatus(invite, now);
    if (status === 'UNUSED') return;
    if (status === 'EXPIRED')
      throw this.inviteGone('INVITE_EXPIRED', 'This invite has expired.');
    if (status === 'REVOKED')
      throw this.inviteGone('INVITE_REVOKED', 'This invite has been revoked.');
    throw this.inviteGone('INVITE_USED', 'This invite has already been used.');
  }

  private inviteNotFound(
    code: OwnerInviteErrorCode,
    message: string,
  ): NotFoundException {
    return new NotFoundException({ statusCode: 404, code, message });
  }

  private inviteGone(
    code: OwnerInviteErrorCode,
    message: string,
  ): GoneException {
    return new GoneException({ statusCode: 410, code, message });
  }

  private isVenueSlugConflict(error: unknown): boolean {
    if (typeof error !== 'object' || error === null || !('code' in error))
      return false;
    const prismaError = error as {
      code?: unknown;
      meta?: { target?: unknown };
    };
    if (prismaError.code !== 'P2002') return false;
    const target = prismaError.meta?.target;
    // The redeem transaction also writes booking settings and opening hours,
    // but those rows are new and cannot collide, so any P2002 here is the
    // venue slug. Revisit this if the transaction gains other unique writes.
    if (target === undefined) return true;
    if (typeof target === 'string')
      return target.toLowerCase().includes('slug');
    if (Array.isArray(target))
      return target.some(
        (field) =>
          typeof field === 'string' && field.toLowerCase().includes('slug'),
      );
    return true;
  }

  private inviteConflict(
    code: OwnerInviteErrorCode,
    message: string,
  ): ConflictException {
    return new ConflictException({ statusCode: 409, code, message });
  }
}
