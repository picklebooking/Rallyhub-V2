import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { AuthorizationService } from '../authorization/authorization.service';
import { StorageService } from '../storage/storage.service';
import { VenuesRepository } from './venues.repository';
import { VenueImagesService } from './venue-images.service';

const activityActor = {
  userId: 'user-1',
  name: 'Owner',
  email: 'owner@example.com',
  role: 'OWNER' as const,
};
const venue = {
  id: 'venue-1',
  tenantId: 'tenant-1',
  coverImage: null,
  logo: null,
};

describe('VenueImagesService', () => {
  let venues: jest.Mocked<VenuesRepository>;
  let authorization: jest.Mocked<AuthorizationService>;
  let storage: jest.Mocked<StorageService>;
  let service: VenueImagesService;
  const activity = { resolveActor: jest.fn<() => Promise<unknown>>() };

  beforeEach(() => {
    venues = {
      findById: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<VenuesRepository>;
    authorization = {
      assertCanManageVenue: jest.fn(),
    } as unknown as jest.Mocked<AuthorizationService>;
    storage = {
      createUploadUrl: jest.fn(),
      createDownloadUrl: jest.fn(),
      publicUrl: jest.fn(),
      headObject: jest.fn(),
      deleteObject: jest.fn(),
    } as unknown as jest.Mocked<StorageService>;
    venues.findById.mockResolvedValue(
      venue as Awaited<ReturnType<VenuesRepository['findById']>>,
    );
    activity.resolveActor.mockResolvedValue(activityActor);
    service = new VenueImagesService(
      venues,
      authorization,
      storage,
      activity as never,
    );
  });

  it('checks venue management before issuing an upload URL', async () => {
    storage.createUploadUrl.mockResolvedValue({
      uploadUrl: 'https://example.test/upload',
      expiresInSeconds: 300,
    });
    const result = await service.uploadUrl('owner', venue.id, 'cover', {
      contentType: 'image/png',
      sizeBytes: 100,
    });
    expect(authorization.assertCanManageVenue).toHaveBeenCalledWith(
      'owner',
      venue.tenantId,
      venue.id,
    );
    expect(result.key).toMatch(/^venues\/venue-1\/cover\/[0-9a-f-]+\.png$/);
    expect(storage.createUploadUrl).toHaveBeenCalledWith(
      result.key,
      'image/png',
      100,
    );
  });

  it('does not issue an upload URL when venue access is denied', async () => {
    authorization.assertCanManageVenue.mockRejectedValue(
      new ForbiddenException(),
    );
    await expect(
      service.uploadUrl('stranger', venue.id, 'logo', {
        contentType: 'image/png',
        sizeBytes: 100,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(storage.createUploadUrl).not.toHaveBeenCalled();
  });

  it('rejects a key for another venue before changing the record', async () => {
    await expect(
      service.save(
        'owner',
        venue.id,
        'cover',
        'venues/venue-2/cover/12345678-1234-1234-1234-123456789abc.png',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(venues.update).not.toHaveBeenCalled();
  });

  it('requires an uploaded object before saving a photo', async () => {
    storage.headObject.mockResolvedValue(null);
    await expect(
      service.save(
        'owner',
        venue.id,
        'cover',
        'venues/venue-1/cover/12345678-1234-1234-1234-123456789abc.png',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(venues.update).not.toHaveBeenCalled();
  });
});
