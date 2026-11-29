import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const OWNER_INVITE_LIST_SELECT = {
  id: true,
  email: true,
  note: true,
  expiresAt: true,
  revokedAt: true,
  redeemedAt: true,
  createdAt: true,
  createdBy: { select: { name: true, email: true } },
  tenant: { select: { id: true, name: true } },
} satisfies Prisma.OwnerInviteSelect;

const OWNER_INVITE_STATE_SELECT = {
  id: true,
  expiresAt: true,
  revokedAt: true,
  redeemedAt: true,
} satisfies Prisma.OwnerInviteSelect;

export type OwnerInviteListRecord = Prisma.OwnerInviteGetPayload<{
  select: typeof OWNER_INVITE_LIST_SELECT;
}>;

export type OwnerInviteStateRecord = Prisma.OwnerInviteGetPayload<{
  select: typeof OWNER_INVITE_STATE_SELECT;
}>;

@Injectable()
export class OwnerInvitesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(args: {
    tokenHash: string;
    email: string | null;
    note: string | null;
    createdById: string;
    expiresAt: Date;
  }): Promise<{ id: string; expiresAt: Date }> {
    return this.prisma.db.ownerInvite.create({
      data: args,
      select: { id: true, expiresAt: true },
    });
  }

  list(): Promise<OwnerInviteListRecord[]> {
    return this.prisma.db.ownerInvite.findMany({
      select: OWNER_INVITE_LIST_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  findState(id: string): Promise<OwnerInviteStateRecord | null> {
    return this.prisma.db.ownerInvite.findUnique({
      where: { id },
      select: OWNER_INVITE_STATE_SELECT,
    });
  }

  revoke(id: string, now: Date): Promise<number> {
    return this.prisma.db.ownerInvite
      .updateMany({
        where: {
          id,
          redeemedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { revokedAt: now },
      })
      .then((result) => result.count);
  }
}
