import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const TEAM_MEMBER_SELECT = {
  id: true,
  userId: true,
  role: true,
  venueId: true,
  user: { select: { name: true, email: true, image: true } },
} satisfies Prisma.TenantMemberSelect;

type TeamMemberRow = Prisma.TenantMemberGetPayload<{
  select: typeof TEAM_MEMBER_SELECT;
}>;

export type VenueTeamMemberRecord = {
  id: string;
  userId: string;
  name: string | null;
  email: string;
  imageUrl: string | null;
  role: 'OWNER' | 'STAFF';
  scope: 'TENANT' | 'VENUE';
};

@Injectable()
export class VenueTeamRepository {
  constructor(private readonly prisma: PrismaService) {}

  findVenue(venueId: string): Promise<{
    id: string;
    tenantId: string;
  } | null> {
    return this.prisma.db.venue.findUnique({
      where: { id: venueId },
      select: { id: true, tenantId: true },
    });
  }

  async isTenantOwner(tenantId: string, userId: string): Promise<boolean> {
    const owner = await this.prisma.db.tenantMember.findFirst({
      where: {
        tenantId,
        userId,
        role: 'OWNER',
        venueId: null,
        isActive: true,
      },
      select: { id: true },
    });
    return owner !== null;
  }

  async listMembers(
    tenantId: string,
    venueId: string,
  ): Promise<VenueTeamMemberRecord[]> {
    const rows = await this.prisma.db.tenantMember.findMany({
      where: {
        tenantId,
        isActive: true,
        OR: [{ venueId: null }, { venueId }],
      },
      select: TEAM_MEMBER_SELECT,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map((row) => this.toMember(row));
  }

  async findMember(
    tenantId: string,
    venueId: string,
    memberId: string,
  ): Promise<VenueTeamMemberRecord | null> {
    const row = await this.prisma.db.tenantMember.findFirst({
      where: {
        id: memberId,
        tenantId,
        isActive: true,
        OR: [{ venueId: null }, { venueId }],
      },
      select: TEAM_MEMBER_SELECT,
    });
    return row ? this.toMember(row) : null;
  }

  private toMember(row: TeamMemberRow): VenueTeamMemberRecord {
    return {
      id: row.id,
      userId: row.userId,
      name: row.user.name,
      email: row.user.email,
      imageUrl: row.user.image,
      role: row.role,
      scope: row.venueId === null ? 'TENANT' : 'VENUE',
    };
  }
}
