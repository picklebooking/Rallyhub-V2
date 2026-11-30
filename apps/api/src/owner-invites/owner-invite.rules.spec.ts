import {
  inviteStatus,
  emailAllowed,
  generateInviteToken,
  hashInviteToken,
  normalizeRedeemInput,
} from './owner-invite.rules';

describe('owner invite rules', () => {
  it('generates unique 32-byte base64url tokens and their stable SHA-256 hashes', () => {
    const first = generateInviteToken();
    const second = generateInviteToken();

    expect(first.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first.token).not.toBe(second.token);
    expect(first.tokenHash).toBe(hashInviteToken(first.token));
    expect(first.tokenHash).not.toBe(first.token);
    expect(first.tokenHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it.each([
    [
      {
        redeemedAt: new Date('2026-01-01'),
        revokedAt: null,
        expiresAt: new Date('2027-01-01'),
      },
      'REDEEMED',
    ],
    [
      {
        redeemedAt: null,
        revokedAt: new Date('2026-01-01'),
        expiresAt: new Date('2027-01-01'),
      },
      'REVOKED',
    ],
    [
      { redeemedAt: null, revokedAt: null, expiresAt: new Date('2026-01-01') },
      'EXPIRED',
    ],
    [
      { redeemedAt: null, revokedAt: null, expiresAt: new Date('2026-01-02') },
      'UNUSED',
    ],
  ] as const)('derives invite status from timestamps', (invite, expected) => {
    expect(inviteStatus(invite, new Date('2026-01-01'))).toBe(expected);
  });

  it('treats the expiry instant as expired', () => {
    const now = new Date('2026-01-01T00:00:00.000Z');
    expect(
      inviteStatus({ redeemedAt: null, revokedAt: null, expiresAt: now }, now),
    ).toBe('EXPIRED');
  });

  it('gives redeemed status precedence over revoked and expired timestamps', () => {
    expect(
      inviteStatus(
        {
          redeemedAt: new Date('2026-01-01'),
          revokedAt: new Date('2026-01-01'),
          expiresAt: new Date('2025-01-01'),
        },
        new Date('2026-01-02'),
      ),
    ).toBe('REDEEMED');
  });

  it('allows any account email for an unbound invite and matches bound addresses case-insensitively', () => {
    expect(emailAllowed(null, 'someone@example.com')).toBe(true);
    expect(emailAllowed('Owner@Example.com', ' owner@example.COM ')).toBe(true);
    expect(emailAllowed('owner@example.com', 'other@example.com')).toBe(false);
  });

  const validInput = {
    businessName: '  Northside Racquet Group  ',
    venueName: '  Northside Club  ',
    slug: 'northside-club',
  };

  it('trims names and applies the default venue timezone', () => {
    expect(normalizeRedeemInput(validInput)).toEqual({
      ok: true,
      value: {
        businessName: 'Northside Racquet Group',
        venueName: 'Northside Club',
        slug: 'northside-club',
        city: undefined,
        timezone: 'Asia/Manila',
        phone: undefined,
      },
    });
  });

  it.each([
    [{ ...validInput, businessName: '  ' }, 'business name'],
    [{ ...validInput, businessName: 'A' }, 'business name'],
    [{ ...validInput, businessName: 'B'.repeat(81) }, 'business name'],
    [{ ...validInput, venueName: '' }, 'venue name'],
    [{ ...validInput, venueName: 'A' }, 'venue name'],
    [{ ...validInput, venueName: 'V'.repeat(81) }, 'venue name'],
    [{ ...validInput, slug: 'bad--slug' }, 'slug'],
    [{ ...validInput, slug: 'admin' }, 'reserved'],
    [{ ...validInput, timezone: 'Mars/Phobos' }, 'timezone'],
  ])('rejects invalid input %j', (input, message) => {
    const result = normalizeRedeemInput(input);
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.error.toLowerCase()).toContain(message);
  });

  it('trims optional city and phone and accepts a valid timezone', () => {
    expect(
      normalizeRedeemInput({
        ...validInput,
        city: '  Cebu City ',
        phone: ' +63 123 ',
        timezone: 'Asia/Singapore',
      }),
    ).toMatchObject({
      ok: true,
      value: {
        city: 'Cebu City',
        phone: '+63 123',
        timezone: 'Asia/Singapore',
      },
    });
  });
});
