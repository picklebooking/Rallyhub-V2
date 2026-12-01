import { createHash, randomBytes } from 'node:crypto';
import type { OwnerInviteStatus } from '@workspace/shared';
import {
  DEFAULT_VENUE_BOOKING_SETTINGS,
  isValidTimeZone,
  parseHhMm,
  validateBookingSettings,
  WEEKDAY_KEYS,
  type BookingRules,
  type DayWindow,
  type WeeklyWindows,
  type WeekdayEnum,
} from '../court-book/booking-rules';
import type { CourtSetting, PaymentMode } from '../generated/prisma/client';
import { normalizeVenueOnboardingFields } from '../venues/venue-onboarding-fields';
import { VENUE_RATE_PATTERN } from '../venues/dto/put-venue-payment-settings.dto';
import {
  getSlugValidationError,
  isValidSlug,
} from '../venues/venue-slug.utils';

export type RedeemInput = {
  businessName: string;
  venueName: string;
  slug: string;
  city?: string;
  address?: unknown;
  email?: unknown;
  description?: unknown;
  timezone?: string;
  phone?: string;
  courtSetting?: unknown;
  amenities?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  facebookUrl?: unknown;
  instagramUrl?: unknown;
  termsAccepted?: unknown;
  operatingDays?: unknown;
  courtCount?: number | null;
  hours?: { opensAt: string; closesAt: string } | null;
  rates?: {
    hourlyRate: string;
    eveningRate?: string | null;
    eveningStartsAtMinute?: number | null;
  } | null;
  paymentMode?: string | null;
};

export const MAX_ONBOARDING_COURTS = 12;
const PAYMENT_MODES: readonly PaymentMode[] = ['MANUAL_QR', 'PAYMONGO'];
/**
 * Payment modes an owner can pick at onboarding. PayMongo is not live yet;
 * add 'PAYMONGO' here to enable it.
 */
export const ONBOARDING_PAYMENT_MODES: readonly PaymentMode[] = ['MANUAL_QR'];

export type NormalizedRedeemRates = {
  hourlyRate: string;
  eveningRate: string | null;
  /** Undefined keeps the column default. */
  eveningStartsAtMinute: number | undefined;
};

export type NormalizedRedeemInput = {
  businessName: string;
  venueName: string;
  slug: string;
  city: string | undefined;
  address: string | null | undefined;
  email: string | null | undefined;
  description: string | null | undefined;
  timezone: string;
  phone: string | undefined;
  courtSetting: CourtSetting | null | undefined;
  amenities: string[] | undefined;
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  facebookUrl: string | null | undefined;
  instagramUrl: string | null | undefined;
  termsAccepted: boolean | undefined;
  operatingDays: WeekdayEnum[] | undefined;
  /** Each field is undefined when the request omitted it. */
  courtCount: number | undefined;
  bookingRules: BookingRules | undefined;
  rates: NormalizedRedeemRates | undefined;
  paymentMode: PaymentMode | undefined;
};

export type NormalizeRedeemInputResult =
  | { ok: true; value: NormalizedRedeemInput }
  | { ok: false; error: string };

export const VENUE_TERMS_VERSION = 'venue-owner-v1';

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

  const courtCount = input.courtCount ?? undefined;
  if (
    courtCount !== undefined &&
    (!Number.isInteger(courtCount) ||
      courtCount < 1 ||
      courtCount > MAX_ONBOARDING_COURTS)
  )
    return {
      ok: false,
      error: `Court count must be a whole number from 1 to ${MAX_ONBOARDING_COURTS}.`,
    };

  const rates = input.rates ? normalizeRates(input.rates) : undefined;
  if (rates && !rates.ok) return { ok: false, error: rates.error };

  const paymentMode = input.paymentMode ?? undefined;
  if (paymentMode !== undefined && !isPaymentMode(paymentMode))
    return {
      ok: false,
      error: 'Payment mode must be MANUAL_QR or PAYMONGO.',
    };
  if (
    paymentMode !== undefined &&
    !ONBOARDING_PAYMENT_MODES.includes(paymentMode)
  )
    return {
      ok: false,
      error:
        paymentMode === 'PAYMONGO'
          ? 'PayMongo is not available yet.'
          : 'That payment mode is not available yet.',
    };

  const venueFields = normalizeVenueOnboardingFields(input);
  if (!venueFields.ok) return venueFields;

  const termsAccepted = input.termsAccepted;
  if (termsAccepted !== undefined && typeof termsAccepted !== 'boolean')
    return { ok: false, error: 'Terms agreement must be true or false.' };

  const operatingDays = normalizeOperatingDays(input.operatingDays);
  if (!operatingDays.ok) return operatingDays;

  const bookingRules = input.hours
    ? normalizeHours(input.hours, operatingDays.value)
    : operatingDays.value
      ? normalizeDefaultHours(operatingDays.value)
      : undefined;
  if (bookingRules && !bookingRules.ok)
    return { ok: false, error: bookingRules.error };

  return {
    ok: true,
    value: {
      businessName,
      venueName,
      slug,
      city: input.city?.trim() || undefined,
      ...venueFields.value,
      timezone,
      phone: input.phone?.trim() || undefined,
      termsAccepted,
      operatingDays: operatingDays.value,
      courtCount,
      bookingRules: bookingRules?.value,
      rates: rates?.value,
      paymentMode,
    },
  };
}

export function onboardingCourtNames(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `Court ${index + 1}`);
}

type RuleResult<T> = { ok: true; value: T } | { ok: false; error: string };

/**
 * Same opening and closing time for every weekday. Closing must be after
 * opening; "00:00" closes at midnight (closesAtMinute 0, as the booking
 * settings model stores it). "00:00" to "00:00" means open all day, which is
 * stored as an explicit 24-hour window.
 */
function normalizeHours(
  hours: {
    opensAt: string;
    closesAt: string;
  },
  operatingDays?: WeekdayEnum[],
): RuleResult<BookingRules> {
  const opensAtMinute = parseHhMm(hours.opensAt);
  if (opensAtMinute === null)
    return {
      ok: false,
      error: 'Opening time must be HH:MM on the hour or half hour.',
    };
  const closesAtMinute = parseHhMm(hours.closesAt);
  if (closesAtMinute === null)
    return {
      ok: false,
      error: 'Closing time must be HH:MM on the hour or half hour.',
    };
  if (closesAtMinute !== 0 && closesAtMinute <= opensAtMinute)
    return {
      ok: false,
      error: 'Closing time must be after opening time.',
    };

  const { minDurationHours } = DEFAULT_VENUE_BOOKING_SETTINGS;
  const length = (closesAtMinute || 24 * 60) - opensAtMinute;
  if (length < minDurationHours * 60)
    return {
      ok: false,
      error: `Opening hours must be at least ${minDurationHours} hour long.`,
    };

  const days =
    operatingDays ??
    WEEKDAY_KEYS.map((day) => day.toUpperCase() as WeekdayEnum);
  const selectedDays = new Set(days.map((day) => day.toLowerCase()));
  const window: DayWindow = {
    opensAtMinute,
    closesAtMinute,
    ...(opensAtMinute === 0 && closesAtMinute === 0
      ? { isOpen24Hours: true }
      : {}),
  };
  const weeklyWindows = Object.fromEntries(
    WEEKDAY_KEYS.map((day) => [day, selectedDays.has(day) ? window : null]),
  ) as WeeklyWindows;
  const rules: BookingRules = {
    ...DEFAULT_VENUE_BOOKING_SETTINGS,
    weeklyWindows,
  };
  // Defence in depth: the shared validator must agree with the checks above.
  const error = validateBookingSettings(rules);
  if (error !== null) return { ok: false, error };
  return { ok: true, value: rules };
}

function normalizeOperatingDays(
  value: unknown,
): RuleResult<WeekdayEnum[] | undefined> {
  if (value === undefined) return { ok: true, value: undefined };
  if (!Array.isArray(value))
    return { ok: false, error: 'Operating days must be a list of weekdays.' };
  if (value.length === 0)
    return { ok: false, error: 'Choose at least one operating day.' };
  const validDays = WEEKDAY_KEYS.map((day) => day.toUpperCase());
  const days: WeekdayEnum[] = [];
  const seen = new Set<string>();
  for (const day of value) {
    if (typeof day !== 'string' || !validDays.includes(day))
      return {
        ok: false,
        error: 'Operating days must be valid weekdays.',
      };
    if (!seen.has(day)) {
      days.push(day as WeekdayEnum);
      seen.add(day);
    }
  }
  return { ok: true, value: days };
}

function normalizeDefaultHours(days: WeekdayEnum[]): RuleResult<BookingRules> {
  const selectedDays = new Set(days.map((day) => day.toLowerCase()));
  const weeklyWindows = Object.fromEntries(
    WEEKDAY_KEYS.map((day) => [
      day,
      selectedDays.has(day)
        ? DEFAULT_VENUE_BOOKING_SETTINGS.weeklyWindows[day]
        : null,
    ]),
  ) as WeeklyWindows;
  const rules: BookingRules = {
    ...DEFAULT_VENUE_BOOKING_SETTINGS,
    weeklyWindows,
  };
  const error = validateBookingSettings(rules);
  if (error !== null) return { ok: false, error };
  return { ok: true, value: rules };
}

function normalizeRates(
  rates: NonNullable<RedeemInput['rates']>,
): RuleResult<NormalizedRedeemRates> {
  if (!isRate(rates.hourlyRate))
    return {
      ok: false,
      error:
        'Hourly rate must be a positive amount with up to 2 decimal places.',
    };
  const eveningRate = rates.eveningRate ?? null;
  if (eveningRate !== null && !isRate(eveningRate))
    return {
      ok: false,
      error:
        'Evening rate must be a positive amount with up to 2 decimal places.',
    };
  const eveningStartsAtMinute = rates.eveningStartsAtMinute ?? undefined;
  if (
    eveningStartsAtMinute !== undefined &&
    (!Number.isInteger(eveningStartsAtMinute) ||
      eveningStartsAtMinute < 0 ||
      eveningStartsAtMinute > 1439)
  )
    return {
      ok: false,
      error: 'Evening start must be a minute of the day from 0 to 1439.',
    };
  return {
    ok: true,
    value: { hourlyRate: rates.hourlyRate, eveningRate, eveningStartsAtMinute },
  };
}

function isRate(value: unknown): value is string {
  return typeof value === 'string' && VENUE_RATE_PATTERN.test(value);
}

function isPaymentMode(value: string): value is PaymentMode {
  return (PAYMENT_MODES as readonly string[]).includes(value);
}
