import { ActivityLogService } from '../activity-log/activity-log.service';
import { memberActivity } from './member-activity';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { VenueTeamMember, VenueTeamResponse } from '@workspace/shared';
import { AuthorizationService } from '../authorization/authorization.service';
import { ErrorConstant } from '../constants/error-code.constant';
import { TenantRole } from '../generated/prisma/enums';
import { TenantMemberRepository } from './tenant-member.repository';
import type { LockedMembershipStore } from './tenant-member.repository';
import { VenueTeamRepository } from './venue-team.repository';
import type { VenueTeamMemberRecord } from './venue-team.repository';

const MESSAGES = ErrorConstant.TENANT_MEMBER_MESSAGES;

@Injectable()
export class VenueTeamService {
  constructor(
    private readonly teamRepository: VenueTeamRepository,
    private readonly memberRepository: TenantMemberRepository,
    private readonly authorization: AuthorizationService,
    private readonly activity: ActivityLogService,
  ) {}

  async list(venueId: string, userId: string): Promise<VenueTeamResponse> {
    const venue = await this.findVenue(venueId);
    await this.authorization.assertCanManageVenue(
      userId,
      venue.tenantId,
      venue.id,
    );
    const canManage = await this.teamRepository.isTenantOwner(
      venue.tenantId,
      userId,
    );
    return {
      canManage,
      members: (
        await this.teamRepository.listMembers(venue.tenantId, venue.id)
      ).map((member) => this.toResponseMember(member, userId, canManage)),
    };
  }

  async add(
    venueId: string,
    ownerId: string,
    email: string,
  ): Promise<VenueTeamMember> {
    const venue = await this.findVenue(venueId);
    const memberId = await this.withOwnerLock(
      venue.tenantId,
      ownerId,
      async (store) => {
        if (!(await store.venueBelongsToTenant(venue.id))) {
          throw new NotFoundException('Venue not found');
        }
        const userId = await store.findUserIdByEmail(email);
        if (userId === null) throw new NotFoundException(MESSAGES.NOT_FOUND);
        if (await store.findActiveApplicableMembership(userId, venue.id)) {
          throw new ConflictException(MESSAGES.ALREADY_EXISTS);
        }
        const sameScope = await store.findSameScope(userId, venue.id);
        const identity = await store.memberIdentity(userId);
        if (sameScope) {
          const content = await store.reactivate(
            sameScope.id,
            TenantRole.STAFF,
          );
          await store.audit(
            memberActivity(
              'TEAM_MEMBER_REACTIVATED',
              sameScope,
              content,
              identity,
            ),
          );
          return content.id;
        }
        const content = await store.insert(userId, TenantRole.STAFF, venue.id);
        await store.audit(
          memberActivity('TEAM_MEMBER_ADDED', null, content, identity),
        );
        return content.id;
      },
    );
    const member = await this.teamRepository.findMember(
      venue.tenantId,
      venue.id,
      memberId,
    );
    if (!member) throw new NotFoundException(MESSAGES.NOT_FOUND);
    return this.toResponseMember(member, ownerId, true);
  }

  async changeRole(
    venueId: string,
    ownerId: string,
    memberId: string,
    role: 'OWNER' | 'STAFF',
  ): Promise<VenueTeamMember> {
    const venue = await this.findVenue(venueId);
    const destinationId = await this.withOwnerLock(
      venue.tenantId,
      ownerId,
      async (store) => {
        if (!(await store.venueBelongsToTenant(venue.id)))
          throw new NotFoundException('Venue not found');
        const target = await store.findActive(memberId);
        if (!target || (target.venueId !== null && target.venueId !== venue.id))
          throw new NotFoundException(MESSAGES.NOT_FOUND);
        if (target.venueId === null && target.role === 'STAFF')
          throw new ConflictException('Tenant-wide staff are read only.');
        if (target.role === role) return target.id;
        if (
          target.role === 'OWNER' &&
          (await store.countActiveOwnersExcept(target.id)) === 0
        )
          throw new ConflictException(MESSAGES.LAST_OWNER);
        const scope = role === 'OWNER' ? null : venue.id;
        const destination = await store.findSameScope(target.userId, scope);
        if (
          destination?.isActive &&
          destination.venueId === null &&
          destination.role === 'STAFF'
        )
          throw new ConflictException('Tenant-wide staff are read only.');
        await store.deactivateVenueMemberships(target.userId);
        if (target.venueId === null) await store.softDelete(target.id);
        const next = destination
          ? destination.isActive && role === 'OWNER'
            ? await store.update(destination.id, { role, venueId: scope })
            : await store.reactivate(destination.id, role)
          : await store.insert(target.userId, role, scope);
        const entry = memberActivity(
          'TEAM_MEMBER_ROLE_CHANGED',
          target,
          next,
          await store.memberIdentity(target.userId),
        );
        await store.audit({
          ...entry,
          before: { ...entry.before, venueId: target.venueId },
          after: { ...entry.after, venueId: scope },
          metadata: {
            affectedUserId: target.userId,
            venueAccessReconciled: true,
          },
        });
        return next.id;
      },
    );
    const member = await this.teamRepository.findMember(
      venue.tenantId,
      venue.id,
      destinationId,
    );
    if (!member) throw new NotFoundException(MESSAGES.NOT_FOUND);
    return this.toResponseMember(
      member,
      ownerId,
      await this.teamRepository.isTenantOwner(venue.tenantId, ownerId),
    );
  }

  async remove(
    venueId: string,
    ownerId: string,
    memberId: string,
  ): Promise<void> {
    const venue = await this.findVenue(venueId);
    await this.withOwnerLock(venue.tenantId, ownerId, async (store) => {
      if (!(await store.venueBelongsToTenant(venue.id))) {
        throw new NotFoundException('Venue not found');
      }
      const member = await store.findActive(memberId);
      if (!member) throw new NotFoundException(MESSAGES.NOT_FOUND);
      if (member.venueId === null) {
        if (
          member.role === TenantRole.OWNER &&
          (await store.countActiveOwnersExcept(member.id)) === 0
        ) {
          throw new ConflictException(MESSAGES.LAST_OWNER);
        }
        throw new ConflictException(
          'Tenant-wide members cannot be removed from a venue team.',
        );
      }
      if (member.venueId !== venue.id) {
        throw new NotFoundException(MESSAGES.NOT_FOUND);
      }
      const identity = await store.memberIdentity(member.userId);
      const after = await store.softDelete(member.id);
      await store.audit(
        memberActivity('TEAM_MEMBER_REMOVED', member, after, identity),
      );
    });
  }

  private async findVenue(venueId: string): Promise<{
    id: string;
    tenantId: string;
  }> {
    const venue = await this.teamRepository.findVenue(venueId);
    if (!venue) throw new NotFoundException('Venue not found');
    return venue;
  }

  private toResponseMember(
    member: VenueTeamMemberRecord,
    currentUserId: string,
    canManage: boolean,
  ): VenueTeamMember {
    return {
      id: member.id,
      name: member.name,
      email: member.email,
      imageUrl: member.imageUrl,
      role: member.role,
      scope: member.scope,
      canChangeRole:
        canManage && (member.scope === 'VENUE' || member.role === 'OWNER'),
      canRemove:
        canManage && member.scope === 'VENUE' && member.role === 'STAFF',
      isYou: member.userId === currentUserId,
    };
  }

  private async withOwnerLock<T>(
    tenantId: string,
    ownerId: string,
    work: (store: LockedMembershipStore) => Promise<T>,
  ): Promise<T> {
    const actor = await this.activity.resolveActor(ownerId, tenantId);
    const outcome = await this.memberRepository.withTenantLock(
      tenantId,
      actor,
      async (store) => {
        if (!(await store.isActiveOwner(ownerId))) {
          throw new ForbiddenException(MESSAGES.FORBIDDEN);
        }
        return work(store);
      },
    );
    switch (outcome.kind) {
      case 'DONE':
        return outcome.value;
      case 'TENANT_NOT_FOUND':
        throw new NotFoundException(MESSAGES.TENANT_NOT_FOUND);
      case 'ALREADY_EXISTS':
        throw new ConflictException(MESSAGES.ALREADY_EXISTS);
      case 'BUSY':
        throw new ConflictException(MESSAGES.BUSY);
    }
  }
}
