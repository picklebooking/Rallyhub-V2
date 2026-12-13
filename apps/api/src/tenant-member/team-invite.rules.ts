export const TEAM_INVITE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
export function normalizedTeamEmail(email: string): string {
  return email.trim().toLowerCase();
}
export function teamInviteState(
  invite: { acceptedAt: Date | null; revokedAt: Date | null; expiresAt: Date },
  now: Date,
): 'OPEN' | 'EXPIRED' | 'REVOKED' | 'ACCEPTED' {
  if (invite.acceptedAt) return 'ACCEPTED';
  if (invite.revokedAt) return 'REVOKED';
  return invite.expiresAt <= now ? 'EXPIRED' : 'OPEN';
}
