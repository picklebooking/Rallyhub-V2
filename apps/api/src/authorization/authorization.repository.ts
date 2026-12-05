import type { ManagedVenue } from '@workspace/shared';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthorizationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isPlatformAdmin(userId: string): Promise<boolean> {
    const user = await this.prisma.db.user.findUnique({
      where: { id: userId },
      select: { isPlatformAdmin: true },
    });
    return user?.isPlatformAdmin ?? false;
  }

  async hasTenantOwnerMembership(
    userId: string,
    tenantId: string,
  ): Promise<boolean> {
    const member = await this.prisma.db.tenantMember.findFirst({
      where: { userId, tenantId, isActive: true, role: 'OWNER', venueId: null },
      select: { id: true },
    });
    return member !== null;
  }

  async hasTenantWideMembership(
    userId: string,
    tenantId: string,
  ): Promise<boolean> {
    const member = await this.prisma.db.tenantMember.findFirst({
      where: {
        userId,
        tenantId,
        isActive: true,
        role: { in: ['OWNER', 'STAFF'] },
        venueId: null,
      },
      select: { id: true },
    });
    return member !== null;
  }

  async hasActiveTenantMembership(
    userId: string,
    tenantId: string,
  ): Promise<boolean> {
    const member = await this.prisma.db.tenantMember.findFirst({
      where: {
        userId,
        tenantId,
        isActive: true,
        role: { in: ['OWNER', 'STAFF'] },
      },
      select: { id: true },
    });
    return member !== null;
  }

  /**
   * Which activity-log rows a user may read within a tenant: everything for
   * platform admins and tenant-wide members, only their venues for
   * venue-scoped staff, null when they have no access.
   */
  async getActivityScope(
    userId: string,
    tenantId: string,
  ): Promise<{ venueIds: 'ALL' | string[] } | null> {
    if (await this.isPlatformAdmin(userId)) return { venueIds: 'ALL' };
    const members = await this.prisma.db.tenantMember.findMany({
      where: {
        userId,
        tenantId,
        isActive: true,
        role: { in: ['OWNER', 'STAFF'] },
      },
      select: { venueId: true },
    });
    if (members.length === 0) return null;
    if (members.some((m) => m.venueId === null)) return { venueIds: 'ALL' };
    return { venueIds: members.map((m) => m.venueId as string) };
  }

  async hasVenueManagerMembership(
    userId: string,
    tenantId: string,
    venueId: string,
  ): Promise<boolean> {
    const member = await this.prisma.db.tenantMember.findFirst({
      where: {
        userId,
        tenantId,
        isActive: true,
        role: { in: ['OWNER', 'STAFF'] },
        OR: [{ venueId: null }, { venueId }],
      },
      select: { id: true },
    });
    return member !== null;
  }
  async managedVenues(userId: string): Promise<ManagedVenue[]> {
    const memberships = await this.prisma.db.tenantMember.findMany({
      where: { userId, isActive: true, role: { in: ['OWNER', 'STAFF'] } },
      select: { tenantId: true, venueId: true },
    });
    if (memberships.length === 0) return [];
    return this.prisma.db.venue.findMany({
      where: {
        OR: memberships.map((member) => ({
          tenantId: member.tenantId,
          ...(member.venueId === null ? {} : { id: member.venueId }),
        })),
      },
      select: {
        id: true,
        slug: true,
        name: true,
        tenantId: true,
        status: true,
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  }
}
