import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateOwnerInviteRequest,
  CreateOwnerInviteResponse,
  ListOwnerInvitesResponse,
  OwnerInviteErrorCode,
} from '@workspace/shared';
import { AuthorizationService } from '../authorization/authorization.service';
import { generateInviteToken, inviteStatus } from './owner-invite.rules';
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
    const invite = await this.repository.create({
      tokenHash,
      email: input.email?.trim().toLowerCase() || null,
      note: input.note?.trim() || null,
      createdById: actorId,
      expiresAt,
    });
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

  async revoke(actorId: string, id: string): Promise<void> {
    await this.authorization.assertPlatformAdmin(actorId);
    const invite = await this.repository.findState(id);
    if (!invite) throw new NotFoundException('Owner invite not found.');
    this.assertRevocable(invite, new Date());

    const changed = await this.repository.revoke(id, new Date());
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

  private inviteConflict(
    code: OwnerInviteErrorCode,
    message: string,
  ): ConflictException {
    return new ConflictException({ statusCode: 409, code, message });
  }
}
