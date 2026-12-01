import { Prisma } from '../generated/prisma/client';
import type { PublicVenueRecord } from './public.repository';
import { toPublicVenue } from './public-venue.mapper';

describe('toPublicVenue', () => {
  it('returns the public profile fields and converts coordinates to numbers', () => {
    const record = {
      id: 'venue-1',
      slug: 'northside',
      name: 'Northside Courts',
      address: '12 Court Lane',
      city: 'Cebu City',
      coverImage: null,
      logo: null,
      description: 'Courts for everyone.',
      courtSetting: 'OUTDOOR',
      amenities: ['Showers', 'Parking'],
      latitude: new Prisma.Decimal('10.315700'),
      longitude: new Prisma.Decimal('123.885400'),
      facebookUrl: 'https://facebook.com/northside',
      instagramUrl: 'https://instagram.com/northside',
      phone: null,
      email: null,
      timezone: 'Asia/Manila',
      hourlyRate: new Prisma.Decimal('800.00'),
      eveningRate: null,
      eveningStartsAtMinute: 1020,
      paymentQrKey: null,
      courts: [],
      bookingSettings: null,
    } as unknown as PublicVenueRecord;

    expect(toPublicVenue(record)).toMatchObject({
      id: 'venue-1',
      courtSetting: 'OUTDOOR',
      amenities: ['Showers', 'Parking'],
      latitude: 10.3157,
      longitude: 123.8854,
      facebookUrl: 'https://facebook.com/northside',
      instagramUrl: 'https://instagram.com/northside',
    });
  });
});
