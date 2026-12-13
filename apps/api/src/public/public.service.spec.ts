import { jest } from '@jest/globals';
import { PublicService } from './public.service';
import { PublicRepository, type PublicVenueRecord } from './public.repository';
import { PrismaService } from '../prisma/prisma.service';
import { FakeStorageService } from '../storage/fake-storage.service';
import { UnconfiguredStorageService } from '../storage/unconfigured-storage.service';
import { venueImageKey } from '../storage/storage.rules';

const record: PublicVenueRecord = {
  id: 'venue-1',
  bookingsPausedAt: null,
  slug: 'club',
  name: 'Club',
  address: null,
  city: null,
  coverImage: null,
  logo: null,
  description: null,
  courtSetting: null,
  amenities: [],
  latitude: null,
  longitude: null,
  facebookUrl: null,
  instagramUrl: null,
  phone: null,
  email: null,
  timezone: 'Asia/Manila',
  hourlyRate: null,
  eveningRate: null,
  eveningStartsAtMinute: 1020,
  paymentQrKey: null,
  courts: [],
  bookingSettings: null,
};

function fixture(coverImage: string | null) {
  const repository = new PublicRepository({} as PrismaService);
  jest
    .spyOn(repository, 'findVenue')
    .mockResolvedValue({ ...record, coverImage });
  const storage = new FakeStorageService();
  return { storage, service: new PublicService(repository, storage) };
}

describe('public venue share images', () => {
  it('returns the permanent URL separately from the signed display cover', async () => {
    const { storage, service } = fixture(
      venueImageKey('venue-1', 'cover', 'png'),
    );
    jest
      .spyOn(storage, 'permanentUrl')
      .mockReturnValue('https://media.test/cover.png');
    const result = await service.detail('club');
    expect(result.shareImage).toBe('https://media.test/cover.png');
    expect(result.coverImage).toContain('token=');
  });

  it('does not present a signed development cover or a missing cover as permanent', async () => {
    for (const cover of [null, venueImageKey('venue-1', 'cover', 'png')]) {
      const { service } = fixture(cover);
      expect((await service.detail('club')).shareImage).toBeNull();
    }
    expect(new UnconfiguredStorageService().permanentUrl()).toBeNull();
  });

  it('accepts external HTTPS images and rejects other schemes and relative values', async () => {
    for (const cover of [
      'https://images.test/cover.jpg',
      'http://images.test/cover.jpg',
      '/cover.jpg',
      'javascript:alert(1)',
    ]) {
      const { service } = fixture(cover);
      expect((await service.detail('club')).shareImage).toBe(
        cover.startsWith('https://') ? cover : null,
      );
    }
  });

  it('keeps detail available when permanent storage URL resolution fails', async () => {
    const { storage, service } = fixture(
      venueImageKey('venue-1', 'cover', 'png'),
    );
    jest.spyOn(storage, 'permanentUrl').mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    expect((await service.detail('club')).shareImage).toBeNull();
  });
});
