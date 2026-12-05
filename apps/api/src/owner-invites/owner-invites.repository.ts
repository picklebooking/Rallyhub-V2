import { ActivityLogService } from '../activity-log/activity-log.service';
import type {
  ActivityActor,
  AuditBuilder,
} from '../activity-log/activity-log.types';
import type { OwnerInvite } from '../generated/prisma/client';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import {
  INTERACTIVE_TX_OPTIONS,
  isRetryableTransactionError,
} from '../prisma/interactive-transaction';
import { weeklyWindowsToRows } from '../court-book/booking-rules';
import { PrismaService } from '../prisma/prisma.service';
import {
  VENUE_TERMS_VERSION,
  onboardingCourtNames,
  type NormalizedRedeemInput,
} from './owner-invite.rules';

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

const OWNER_INVITE_TOKEN_SELECT = {
  id: true,
  email: true,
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

export type OwnerInviteTokenRecord = Prisma.OwnerInviteGetPayload<{
  select: typeof OWNER_INVITE_TOKEN_SELECT;
}>;

export type RedeemOwnerInviteArgs = {
  tokenHash: string;
  now: Date;
  actor: { id: string; email: string; name: string };
  input: NormalizedRedeemInput;
};

export type RedeemOwnerInviteOutcome =
  | {
      kind: 'REDEEMED';
      response: {
        tenantId: string;
        venue: { id: string; slug: string; name: string };
      };
    }
  | { kind: 'NOT_CLAIMED' }
  | { kind: 'BUSY' };

@Injectable()
export class OwnerInvitesRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}

  create(
    args: {
      tokenHash: string;
      email: string | null;
      note: string | null;
      createdById: string;
      expiresAt: Date;
    },
    actor: ActivityActor,
    audit: AuditBuilder<OwnerInvite>,
  ): Promise<{ id: string; expiresAt: Date }> {
    return this.prisma.db.$transaction(async (tx) => {
      const invite = await tx.ownerInvite.create({ data: args });
      await this.activity.record(tx, actor, audit(invite));
      return { id: invite.id, expiresAt: invite.expiresAt };
    }, INTERACTIVE_TX_OPTIONS);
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

  findByTokenHash(tokenHash: string): Promise<OwnerInviteTokenRecord | null> {
    return this.prisma.db.ownerInvite.findUnique({
      where: { tokenHash },
      select: OWNER_INVITE_TOKEN_SELECT,
    });
  }

  async redeem(
    args: RedeemOwnerInviteArgs,
    actor: ActivityActor,
    audit: AuditBuilder<{
      tenantId: string;
      venue: { id: string; slug: string; name: string };
      courts: { id: string; name: string }[];
    }>,
  ): Promise<RedeemOwnerInviteOutcome> {
    let auditFailed = false;
    try {
      return await this.prisma.db.$transaction(async (tx) => {
        const claimed = await tx.ownerInvite.updateMany({
          where: {
            tokenHash: args.tokenHash,
            redeemedAt: null,
            revokedAt: null,
            expiresAt: { gt: args.now },
            OR: [{ email: null }, { email: args.actor.email }],
          },
          data: {
            redeemedAt: args.now,
            redeemedById: args.actor.id,
          },
        });
        if (claimed.count !== 1) return { kind: 'NOT_CLAIMED' };

        const tenant = await tx.tenant.create({
          data: {
            name: args.input.businessName,
            status: 'ACTIVE',
            tenantOwnerName: args.actor.name,
            email: args.actor.email,
          },
          select: { id: true },
        });
        await tx.tenantMember.create({
          data: {
            userId: args.actor.id,
            tenantId: tenant.id,
            role: 'OWNER',
            venueId: null,
            isActive: true,
          },
        });
        const venue = await tx.venue.create({
          data: {
            tenantId: tenant.id,
            name: args.input.venueName,
            slug: args.input.slug,
            address: args.input.address,
            city: args.input.city,
            email: args.input.email,
            description: args.input.description,
            timezone: args.input.timezone,
            country: 'PH',
            phone: args.input.phone,
            courtSetting: args.input.courtSetting,
            amenities: args.input.amenities,
            latitude:
              args.input.latitude == null
                ? args.input.latitude
                : args.input.latitude.toFixed(6),
            longitude:
              args.input.longitude == null
                ? args.input.longitude
                : args.input.longitude.toFixed(6),
            facebookUrl: args.input.facebookUrl,
            instagramUrl: args.input.instagramUrl,
            termsAcceptedAt: args.input.termsAccepted ? args.now : undefined,
            termsVersion: args.input.termsAccepted
              ? VENUE_TERMS_VERSION
              : undefined,
            status: 'PENDING',
            // Decimal columns take the validated strings; money never passes
            // through floating point.
            hourlyRate: args.input.rates?.hourlyRate,
            eveningRate: args.input.rates?.eveningRate,
            eveningStartsAtMinute: args.input.rates?.eveningStartsAtMinute,
            paymentMode: args.input.paymentMode,
          },
          select: { id: true, slug: true, name: true },
        });
        if (args.input.courtCount !== undefined) {
          await tx.court.createMany({
            data: onboardingCourtNames(args.input.courtCount).map((name) => ({
              venueId: venue.id,
              name,
              status: 'ACTIVE',
            })),
          });
        }
        if (args.input.bookingRules !== undefined) {
          const { weeklyWindows, ...scalars } = args.input.bookingRules;
          await tx.venueBookingSettings.create({
            data: {
              venueId: venue.id,
              ...scalars,
              openingHours: { create: weeklyWindowsToRows(weeklyWindows) },
            },
          });
        }
        await tx.ownerInvite.update({
          where: { tokenHash: args.tokenHash },
          data: { tenantId: tenant.id },
        });

        const courts = await tx.court.findMany({
          where: { venueId: venue.id },
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        });
        try {
          await this.activity.record(
            tx,
            actor,
            audit({ tenantId: tenant.id, venue, courts }),
          );
        } catch (error) {
          auditFailed = true;
          throw error;
        }
        return { kind: 'REDEEMED', response: { tenantId: tenant.id, venue } };
      }, INTERACTIVE_TX_OPTIONS);
    } catch (error) {
      if (isRetryableTransactionError(error)) return { kind: 'BUSY' };
      if (auditFailed)
        throw new Error('Owner invite audit failed', { cause: error });
      throw error;
    }
  }

  revoke(
    id: string,
    now: Date,
    actor: ActivityActor,
    audit: AuditBuilder<{ id: string; revokedAt: Date }>,
  ): Promise<number> {
    return this.prisma.db.$transaction(async (tx) => {
      const changed = await tx.ownerInvite.updateMany({
        where: {
          id,
          redeemedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { revokedAt: now },
      });
      if (changed.count === 1)
        await this.activity.record(tx, actor, audit({ id, revokedAt: now }));
      return changed.count;
    }, INTERACTIVE_TX_OPTIONS);
  }
}
