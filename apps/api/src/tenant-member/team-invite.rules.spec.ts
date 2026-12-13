import { teamInviteState, normalizedTeamEmail } from './team-invite.rules';
describe('Team invite rules', () => {
  const now = new Date('2026-12-13T12:00:00Z');
  const open = {
    expiresAt: new Date(+now + 1),
    revokedAt: null,
    acceptedAt: null,
  };
  it('normalizes email for comparison and uniqueness', () => {
    expect(normalizedTeamEmail(' Jef@Example.COM ')).toBe('jef@example.com');
  });
  it('expires at the exact deadline', () => {
    expect(teamInviteState(open, now)).toBe('OPEN');
    expect(teamInviteState({ ...open, expiresAt: now }, now)).toBe('EXPIRED');
  });
  it('keeps accepted and revoked states terminal', () => {
    expect(
      teamInviteState({ ...open, acceptedAt: now }, new Date(+now + 100)),
    ).toBe('ACCEPTED');
    expect(teamInviteState({ ...open, revokedAt: now }, now)).toBe('REVOKED');
  });
});
