import type { CourtSetting } from '../generated/prisma/client';

export type VenueOnboardingFieldsInput = {
  address?: unknown;
  email?: unknown;
  description?: unknown;
  courtSetting?: unknown;
  amenities?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  facebookUrl?: unknown;
  instagramUrl?: unknown;
};

export type NormalizedVenueOnboardingFields = {
  address: string | null | undefined;
  email: string | null | undefined;
  description: string | null | undefined;
  courtSetting: CourtSetting | null | undefined;
  amenities: string[] | undefined;
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  facebookUrl: string | null | undefined;
  instagramUrl: string | null | undefined;
};

export type VenueOnboardingFieldsResult =
  | { ok: true; value: NormalizedVenueOnboardingFields }
  | { ok: false; error: string };

const COURT_SETTINGS = ['INDOOR', 'OUTDOOR', 'BOTH'] as const;

export function normalizeVenueOnboardingFields(
  input: VenueOnboardingFieldsInput,
): VenueOnboardingFieldsResult {
  const address = optionalText(input.address, 'Address', 200);
  if (!address.ok) return address;
  const email = optionalEmail(input.email);
  if (!email.ok) return email;
  const description = optionalText(input.description, 'Description', 500);
  if (!description.ok) return description;

  const courtSetting = optionalCourtSetting(input.courtSetting);
  if (!courtSetting.ok) return courtSetting;
  const amenities = optionalAmenities(input.amenities);
  if (!amenities.ok) return amenities;

  const coordinates = optionalCoordinates(input.latitude, input.longitude);
  if (!coordinates.ok) return coordinates;
  const facebookUrl = optionalSocialUrl(input.facebookUrl, 'Facebook URL');
  if (!facebookUrl.ok) return facebookUrl;
  const instagramUrl = optionalSocialUrl(input.instagramUrl, 'Instagram URL');
  if (!instagramUrl.ok) return instagramUrl;

  return {
    ok: true,
    value: {
      address: address.value,
      email: email.value,
      description: description.value,
      courtSetting: courtSetting.value,
      amenities: amenities.value,
      ...coordinates.value,
      facebookUrl: facebookUrl.value,
      instagramUrl: instagramUrl.value,
    },
  };
}

function optionalText(
  value: unknown,
  label: string,
  maxLength: number,
):
  | { ok: true; value: string | null | undefined }
  | { ok: false; error: string } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null) return { ok: true, value: null };
  if (typeof value !== 'string')
    return { ok: false, error: `${label} must be text.` };
  const text = value.trim();
  if (text.length > maxLength)
    return {
      ok: false,
      error: `${label} must be ${maxLength} characters or fewer.`,
    };
  return { ok: true, value: text || null };
}

function optionalEmail(
  value: unknown,
):
  | { ok: true; value: string | null | undefined }
  | { ok: false; error: string } {
  const result = optionalText(value, 'Email', 120);
  if (!result.ok || result.value == null) return result;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.value))
    return { ok: false, error: 'Email must be a valid email address.' };
  return result;
}

function optionalCourtSetting(
  value: unknown,
):
  | { ok: true; value: CourtSetting | null | undefined }
  | { ok: false; error: string } {
  if (value === undefined || value === null)
    return { ok: true, value: value as null | undefined };
  if (
    typeof value !== 'string' ||
    !(COURT_SETTINGS as readonly string[]).includes(value)
  )
    return {
      ok: false,
      error: 'Court setting must be INDOOR, OUTDOOR or BOTH.',
    };
  return { ok: true, value: value as CourtSetting };
}

function optionalAmenities(
  value: unknown,
): { ok: true; value: string[] | undefined } | { ok: false; error: string } {
  if (value === undefined) return { ok: true, value: undefined };
  if (!Array.isArray(value))
    return { ok: false, error: 'Amenities must be a list of text values.' };
  if (value.length > 20)
    return { ok: false, error: 'Choose no more than 20 amenities.' };

  const amenities: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string')
      return { ok: false, error: 'Each amenity must be text.' };
    const amenity = item.trim();
    if (amenity.length === 0)
      return { ok: false, error: 'Amenities cannot be empty.' };
    if (amenity.length > 40)
      return {
        ok: false,
        error: 'Each amenity must be 40 characters or fewer.',
      };
    const key = amenity.toLocaleLowerCase('en');
    if (!seen.has(key)) {
      amenities.push(amenity);
      seen.add(key);
    }
  }
  return { ok: true, value: amenities };
}

function optionalCoordinates(
  latitude: unknown,
  longitude: unknown,
):
  | {
      ok: true;
      value: {
        latitude: number | null | undefined;
        longitude: number | null | undefined;
      };
    }
  | { ok: false; error: string } {
  if (latitude === undefined && longitude === undefined)
    return { ok: true, value: { latitude: undefined, longitude: undefined } };
  if (latitude === null && longitude === null)
    return { ok: true, value: { latitude: null, longitude: null } };
  if (typeof latitude !== 'number' || typeof longitude !== 'number')
    return {
      ok: false,
      error: 'Latitude and longitude must be provided together.',
    };
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)
    return { ok: false, error: 'Latitude must be between -90 and 90.' };
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
    return { ok: false, error: 'Longitude must be between -180 and 180.' };
  return { ok: true, value: { latitude, longitude } };
}

function optionalSocialUrl(
  value: unknown,
  label: string,
):
  | { ok: true; value: string | null | undefined }
  | { ok: false; error: string } {
  if (value === undefined || value === null)
    return { ok: true, value: value as null | undefined };
  if (typeof value !== 'string')
    return { ok: false, error: `${label} must be a URL.` };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: null };
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed);
  const normalized = hasScheme ? trimmed : `https://${trimmed}`;
  if (normalized.length > 200)
    return { ok: false, error: `${label} must be 200 characters or fewer.` };
  let url: URL;
  try {
    url = new URL(normalized);
  } catch {
    return { ok: false, error: `${label} must be a valid HTTP or HTTPS URL.` };
  }
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    !url.hostname ||
    url.username ||
    url.password
  )
    return { ok: false, error: `${label} must be a valid HTTP or HTTPS URL.` };
  return { ok: true, value: url.toString() };
}
