import { createHash, randomBytes } from 'node:crypto';
import type { OwnerInviteStatus } from '@workspace/shared';
import { isValidTimeZone } from '../court-book/booking-rules';
import {
  getSlugValidationError,
  isValidSlug,
} from '../venues/venue-slug.utils';

export type RedeemInput = {
  businessName: string;
  venueName: string;
  slug: string;
  city?: string;
  timezone?: string;
  phone?: string;
};

export type NormalizedRedeemInput = {
  businessName: string;
  venueName: string;
  slug: string;
  city: string | undefined;
  timezone: string;
  phone: string | undefined;
};

export type NormalizeRedeemInputResult =
  | { ok: true; value: NormalizedRedeemInput }
  | { ok: false; error: string };

export function generateInviteToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, tokenHash: hashInviteToken(token) };
}

export function hashInviteToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function inviteStatus(
  invite: {
    redeemedAt: Date | null;
    revokedAt: Date | null;
    expiresAt: Date;
  },
  now: Date,
): OwnerInviteStatus {
  if (invite.redeemedAt) return 'REDEEMED';
  if (invite.revokedAt) return 'REVOKED';
  if (invite.expiresAt.getTime() <= now.getTime()) return 'EXPIRED';
  return 'UNUSED';
}

export function emailAllowed(
  inviteEmail: string | null,
  userEmail: string,
): boolean {
  return (
    inviteEmail === null ||
    inviteEmail.trim().toLowerCase() === userEmail.trim().toLowerCase()
  );
}

export function normalizeRedeemInput(
  input: RedeemInput,
): NormalizeRedeemInputResult {
  const businessName = input.businessName.trim();
  const venueName = input.venueName.trim();
  if (businessName.length < 2 || businessName.length > 80)
    return { ok: false, error: 'Business name must be 2 to 80 characters.' };
  if (venueName.length < 2 || venueName.length > 80)
    return { ok: false, error: 'Venue name must be 2 to 80 characters.' };

  const slug = input.slug.trim();
  if (!isValidSlug(slug))
    return {
      ok: false,
      error: getSlugValidationError(slug) ?? 'Invalid venue slug.',
    };

  const timezone = input.timezone?.trim() || 'Asia/Manila';
  if (!isValidTimeZone(timezone))
    return { ok: false, error: 'Timezone must be a valid IANA timezone.' };

  return {
    ok: true,
    value: {
      businessName,
      venueName,
      slug,
      city: input.city?.trim() || undefined,
      timezone,
      phone: input.phone?.trim() || undefined,
    },
  };
}
