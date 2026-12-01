import {
  inviteStatus,
  emailAllowed,
  generateInviteToken,
  hashInviteToken,
  normalizeRedeemInput,
  onboardingCourtNames,
} from './owner-invite.rules';
import { DEFAULT_VENUE_BOOKING_SETTINGS } from '../court-book/booking-rules';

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
        address: undefined,
        email: undefined,
        description: undefined,
        timezone: 'Asia/Manila',
        phone: undefined,
        courtSetting: undefined,
        amenities: undefined,
        latitude: undefined,
        longitude: undefined,
        facebookUrl: undefined,
        instagramUrl: undefined,
        termsAccepted: undefined,
        operatingDays: undefined,
        courtCount: undefined,
        bookingRules: undefined,
        rates: undefined,
        paymentMode: undefined,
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

  it('leaves every onboarding field undefined when the request omits them', () => {
    const result = normalizeRedeemInput(validInput);
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.courtCount).toBeUndefined();
    expect(result.value.bookingRules).toBeUndefined();
    expect(result.value.rates).toBeUndefined();
    expect(result.value.paymentMode).toBeUndefined();
  });

  it('treats null onboarding fields like omitted ones', () => {
    const result = normalizeRedeemInput({
      ...validInput,
      courtCount: null,
      hours: null,
      rates: null,
      paymentMode: null,
    });
    expect(result).toMatchObject({
      ok: true,
      value: {
        courtCount: undefined,
        bookingRules: undefined,
        rates: undefined,
        paymentMode: undefined,
      },
    });
  });

  it('normalizes court count, hours for every weekday, rates and payment mode', () => {
    const result = normalizeRedeemInput({
      ...validInput,
      courtCount: 4,
      hours: { opensAt: '06:30', closesAt: '22:00' },
      rates: {
        hourlyRate: '350.50',
        eveningRate: '450',
        eveningStartsAtMinute: 1080,
      },
      paymentMode: 'MANUAL_QR',
    });
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.courtCount).toBe(4);
    expect(result.value.rates).toEqual({
      hourlyRate: '350.50',
      eveningRate: '450',
      eveningStartsAtMinute: 1080,
    });
    expect(result.value.paymentMode).toBe('MANUAL_QR');
    expect(result.value.bookingRules).toMatchObject({
      minDurationHours: DEFAULT_VENUE_BOOKING_SETTINGS.minDurationHours,
      maxDurationHours: DEFAULT_VENUE_BOOKING_SETTINGS.maxDurationHours,
      horizonDays: DEFAULT_VENUE_BOOKING_SETTINGS.horizonDays,
      startAlignment: DEFAULT_VENUE_BOOKING_SETTINGS.startAlignment,
    });
    const windows = Object.values(result.value.bookingRules!.weeklyWindows);
    expect(windows).toHaveLength(7);
    for (const window of windows)
      expect(window).toEqual({ opensAtMinute: 390, closesAtMinute: 1320 });
  });

  it('normalizes optional venue details and de-duplicates amenities and days', () => {
    const result = normalizeRedeemInput({
      ...validInput,
      address: '  12 Court Lane  ',
      email: '  hello@example.com ',
      description: '  Open daily. ',
      courtSetting: 'BOTH',
      amenities: [' Showers ', 'SHOWERS', 'Parking'],
      latitude: 10.3157,
      longitude: 123.8854,
      facebookUrl: 'facebook.com/northside',
      instagramUrl: 'http://instagram.com/northside',
      termsAccepted: true,
      hours: { opensAt: '06:00', closesAt: '22:00' },
      operatingDays: ['MONDAY', 'WEDNESDAY', 'MONDAY'],
    });
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value).toMatchObject({
      address: '12 Court Lane',
      email: 'hello@example.com',
      description: 'Open daily.',
      courtSetting: 'BOTH',
      amenities: ['Showers', 'Parking'],
      latitude: 10.3157,
      longitude: 123.8854,
      facebookUrl: 'https://facebook.com/northside',
      instagramUrl: 'http://instagram.com/northside',
      termsAccepted: true,
      operatingDays: ['MONDAY', 'WEDNESDAY'],
    });
    expect(result.value.bookingRules?.weeklyWindows).toEqual({
      monday: { opensAtMinute: 360, closesAtMinute: 1320 },
      tuesday: null,
      wednesday: { opensAtMinute: 360, closesAtMinute: 1320 },
      thursday: null,
      friday: null,
      saturday: null,
      sunday: null,
    });
  });

  it('uses default hours only on selected days when hours are omitted', () => {
    const result = normalizeRedeemInput({
      ...validInput,
      operatingDays: ['SATURDAY'],
    });
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.bookingRules?.weeklyWindows.saturday).toEqual({
      opensAtMinute: 360,
      closesAtMinute: 0,
    });
    expect(result.value.bookingRules?.weeklyWindows.monday).toBeNull();
  });

  it.each([
    [{ address: 'a'.repeat(201) }, 'Address'],
    [{ email: 'not-an-email' }, 'valid email'],
    [{ email: 'a'.repeat(116) + '@x.io' }, '120 characters'],
    [{ description: 'd'.repeat(501) }, '500 characters'],
    [{ courtSetting: 'ROOFTOP' }, 'Court setting'],
    [{ amenities: ['   '] }, 'cannot be empty'],
    [{ amenities: ['x'.repeat(41)] }, '40 characters'],
    [
      { amenities: Array.from({ length: 21 }, (_, i) => `Amenity ${i}`) },
      '20 amenities',
    ],
    [{ latitude: 91, longitude: 0 }, 'Latitude'],
    [{ latitude: 0 }, 'provided together'],
    [{ latitude: 0, longitude: 181 }, 'Longitude'],
    [{ facebookUrl: 'javascript:alert(1)' }, 'HTTP or HTTPS'],
    [{ instagramUrl: 'i'.repeat(201) }, '200 characters'],
    [{ termsAccepted: 'yes' }, 'true or false'],
    [{ operatingDays: [] }, 'at least one'],
    [{ operatingDays: ['FUNDAY'] }, 'valid weekdays'],
  ])('rejects invalid venue onboarding fields %j', (extra, message) => {
    const result = normalizeRedeemInput({ ...validInput, ...extra });
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.error).toContain(message);
  });

  it('accepts a midnight close as closesAtMinute 0', () => {
    const result = normalizeRedeemInput({
      ...validInput,
      hours: { opensAt: '06:00', closesAt: '00:00' },
    });
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.bookingRules!.weeklyWindows.sunday).toEqual({
      opensAtMinute: 360,
      closesAtMinute: 0,
    });
  });

  it('stores 00:00 to 00:00 as an explicit all-day window on the chosen days', () => {
    const result = normalizeRedeemInput({
      ...validInput,
      hours: { opensAt: '00:00', closesAt: '00:00' },
      operatingDays: ['MONDAY', 'SUNDAY'],
    });
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    const { weeklyWindows } = result.value.bookingRules!;
    const allDay = { opensAtMinute: 0, closesAtMinute: 0, isOpen24Hours: true };
    expect(weeklyWindows.monday).toEqual(allDay);
    expect(weeklyWindows.sunday).toEqual(allDay);
    expect(weeklyWindows.tuesday).toBeNull();
  });

  it('does not flag ordinary or midnight-closing hours as 24 hours', () => {
    const result = normalizeRedeemInput({
      ...validInput,
      hours: { opensAt: '00:00', closesAt: '02:00' },
    });
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.bookingRules!.weeklyWindows.monday).toEqual({
      opensAtMinute: 0,
      closesAtMinute: 120,
    });
  });

  it('keeps an omitted evening rate null and an omitted evening start undefined', () => {
    expect(
      normalizeRedeemInput({ ...validInput, rates: { hourlyRate: '500' } }),
    ).toMatchObject({
      ok: true,
      value: {
        rates: {
          hourlyRate: '500',
          eveningRate: null,
          eveningStartsAtMinute: undefined,
        },
      },
    });
  });

  it.each([1, 12])('accepts a court count of %i', (courtCount) => {
    expect(normalizeRedeemInput({ ...validInput, courtCount })).toMatchObject({
      ok: true,
      value: { courtCount },
    });
  });

  const hours = { opensAt: '08:00', closesAt: '20:00' };
  it.each([
    [{ courtCount: 0 }, 'court count'],
    [{ courtCount: 13 }, 'court count'],
    [{ courtCount: 2.5 }, 'court count'],
    [{ hours: { ...hours, opensAt: '8:00' } }, 'opening time'],
    [{ hours: { ...hours, opensAt: '08:15' } }, 'opening time'],
    [{ hours: { ...hours, closesAt: '24:00' } }, 'closing time'],
    [{ hours: { ...hours, closesAt: '20:45' } }, 'closing time'],
    [{ hours: { opensAt: '20:00', closesAt: '08:00' } }, 'after opening'],
    [{ hours: { opensAt: '10:00', closesAt: '10:00' } }, 'after opening'],
    [{ hours: { opensAt: '10:00', closesAt: '10:30' } }, 'at least 1 hour'],
    [{ hours: { opensAt: '23:30', closesAt: '00:00' } }, 'at least 1 hour'],
    [{ rates: { hourlyRate: '0' } }, 'hourly rate'],
    [{ rates: { hourlyRate: '-1' } }, 'hourly rate'],
    [{ rates: { hourlyRate: '1.001' } }, 'hourly rate'],
    [{ rates: { hourlyRate: 'free' } }, 'hourly rate'],
    [{ rates: { hourlyRate: '100000000.00' } }, 'hourly rate'],
    [{ rates: { hourlyRate: '500', eveningRate: '0.00' } }, 'evening rate'],
    [
      { rates: { hourlyRate: '500', eveningStartsAtMinute: -1 } },
      'evening start',
    ],
    [
      { rates: { hourlyRate: '500', eveningStartsAtMinute: 1440 } },
      'evening start',
    ],
    [
      { rates: { hourlyRate: '500', eveningStartsAtMinute: 60.5 } },
      'evening start',
    ],
    [{ paymentMode: 'CASH' }, 'payment mode'],
    [{ paymentMode: 'PAYMONGO' }, 'paymongo is not available yet'],
    [{ paymentMode: 'manual_qr' }, 'payment mode'],
  ])('rejects invalid onboarding input %j', (extra, message) => {
    const result = normalizeRedeemInput({ ...validInput, ...extra });
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.error.toLowerCase()).toContain(message);
  });

  it('names onboarding courts Court 1 through Court N', () => {
    expect(onboardingCourtNames(3)).toEqual(['Court 1', 'Court 2', 'Court 3']);
  });
});
