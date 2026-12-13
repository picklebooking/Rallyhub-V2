import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '../authorization/authorization.service';
import { Prisma } from '../generated/prisma/client';
import type { Venue } from '../generated/prisma/client';
import { VenuesRepository } from './venues.repository';
import { VenuesService } from './venues.service';

const activityActor = {
  userId: 'user-1',
  name: 'Owner',
  email: 'owner@example.com',
  role: 'OWNER' as const,
};
const activity = {
  resolveActor: jest.fn<() => Promise<typeof activityActor>>(),
};

function createMockVenue(overrides: Partial<Venue> = {}): Venue {
  return {
    id: 'venue-1',
    tenantId: 'tenant-1',
    name: 'Cebu Pickleball Club',
    slug: 'cebu-club',
    status: 'ACTIVE',
    address: '123 Osmena Blvd',
    city: 'Cebu City',
    state: 'Cebu',
    zipCode: '6000',
    country: 'PH',
    timezone: 'Asia/Manila',
    hourlyRate: null,
    eveningRate: null,
    eveningStartsAtMinute: 1020,
    paymentQrKey: null,
    paymentMode: 'MANUAL_QR',
    equipmentRentalEnabled: false,
    bookingsPausedAt: null,
    phone: '032-555-0100',
    email: 'info@cebuclub.com',
    website: 'https://cebuclub.com',
    logo: null,
    coverImage: null,
    description: 'A great pickleball club',
    courtSetting: null,
    amenities: [],
    latitude: null,
    longitude: null,
    facebookUrl: null,
    instagramUrl: null,
    termsAcceptedAt: null,
    termsVersion: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

/** Builds a Prisma foreign-key-violation error the same way the real client throws it. */
function createForeignKeyViolationError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Foreign key violation', {
    code: 'P2003',
    clientVersion: 'test',
  });
}

describe('VenuesService', () => {
  let service: VenuesService;
  let authorization: jest.Mocked<AuthorizationService>;
  let repository: jest.Mocked<VenuesRepository>;

  beforeEach(() => {
    repository = {
      findAll: jest.fn(),
      findAllByTenant: jest.fn(),
      findAllManagedBy: jest.fn(),
      findById: jest.fn(),
      findBySlug: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      slugExists: jest.fn(),
    } as unknown as jest.Mocked<VenuesRepository>;

    authorization = {
      isPlatformAdmin: jest
        .fn<AuthorizationService['isPlatformAdmin']>()
        .mockResolvedValue(false),
      assertPlatformAdmin: jest
        .fn<AuthorizationService['assertPlatformAdmin']>()
        .mockResolvedValue(undefined),
      assertCanEditTenant: jest
        .fn<AuthorizationService['assertCanEditTenant']>()
        .mockResolvedValue(undefined),
      assertCanCreateVenue: jest
        .fn<AuthorizationService['assertCanCreateVenue']>()
        .mockResolvedValue(undefined),
      assertCanManageVenue: jest
        .fn<AuthorizationService['assertCanManageVenue']>()
        .mockResolvedValue(undefined),
    } as unknown as jest.Mocked<AuthorizationService>;
    activity.resolveActor.mockResolvedValue(activityActor);
    service = new VenuesService(repository, authorization, activity as never);
  });

  describe('findAll', () => {
    it('returns only the venues the caller manages', async () => {
      const venues = [
        createMockVenue({ id: 'venue-1', slug: 'cebu-club' }),
        createMockVenue({ id: 'venue-2', slug: 'downtown-courts' }),
      ];
      repository.findAllManagedBy.mockResolvedValue(venues);

      const result = await service.findAll('user-1');

      expect(repository.findAllManagedBy).toHaveBeenCalledWith('user-1');
      expect(repository.findAll).not.toHaveBeenCalled();
      expect(result.venues).toHaveLength(2);
      expect(result.venues[0]?.id).toBe('venue-1');
      expect(result.venues[1]?.id).toBe('venue-2');
    });

    it('returns an empty array for a caller who manages no venue', async () => {
      repository.findAllManagedBy.mockResolvedValue([]);

      const result = await service.findAll('player-1');

      expect(result.venues).toHaveLength(0);
      expect(repository.findAll).not.toHaveBeenCalled();
    });

    it('lets a platform admin list every venue', async () => {
      authorization.isPlatformAdmin.mockResolvedValue(true);
      repository.findAll.mockResolvedValue([createMockVenue()]);

      const result = await service.findAll('admin-1');

      expect(repository.findAllManagedBy).not.toHaveBeenCalled();
      expect(result.venues).toHaveLength(1);
    });

    it('serializes dates as ISO strings', async () => {
      const venue = createMockVenue({
        createdAt: new Date('2026-06-15T10:30:00Z'),
      });
      repository.findAllManagedBy.mockResolvedValue([venue]);

      const result = await service.findAll('user-1');

      expect(result.venues[0]?.createdAt).toBe('2026-06-15T10:30:00.000Z');
    });
  });

  describe('findById', () => {
    it('returns a venue by id for a manager', async () => {
      const venue = createMockVenue();
      repository.findById.mockResolvedValue(venue);

      const result = await service.findById('user-1', 'venue-1');

      expect(authorization.assertCanManageVenue).toHaveBeenCalledWith(
        'user-1',
        'tenant-1',
        'venue-1',
      );
      expect(result.id).toBe('venue-1');
      expect(result.name).toBe('Cebu Pickleball Club');
      expect(result.slug).toBe('cebu-club');
      expect(result.tenantId).toBe('tenant-1');
    });

    it('throws NotFoundException for an unknown id', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findById('user-1', 'nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it("hides another tenant's venue behind a 404", async () => {
      repository.findById.mockResolvedValue(
        createMockVenue({ tenantId: 'tenant-b', status: 'PENDING' }),
      );
      authorization.assertCanManageVenue.mockRejectedValue(
        new ForbiddenException(),
      );

      await expect(
        service.findById('tenant-a-user', 'venue-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findBySlug', () => {
    it('returns a venue by slug for a manager', async () => {
      const venue = createMockVenue();
      repository.findBySlug.mockResolvedValue(venue);

      const result = await service.findBySlug('user-1', 'cebu-club');

      expect(authorization.assertCanManageVenue).toHaveBeenCalledWith(
        'user-1',
        'tenant-1',
        'venue-1',
      );
      expect(result.id).toBe('venue-1');
      expect(result.slug).toBe('cebu-club');
    });

    it('throws NotFoundException for an unknown slug', async () => {
      repository.findBySlug.mockResolvedValue(null);

      await expect(service.findBySlug('user-1', 'unknown')).rejects.toThrow(
        NotFoundException,
      );
    });

    it("hides another tenant's venue behind a 404", async () => {
      repository.findBySlug.mockResolvedValue(
        createMockVenue({ tenantId: 'tenant-b', status: 'PENDING' }),
      );
      authorization.assertCanManageVenue.mockRejectedValue(
        new ForbiddenException(),
      );

      await expect(
        service.findBySlug('tenant-a-user', 'cebu-club'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('checks create permission before validating or writing', async () => {
      authorization.assertCanCreateVenue.mockRejectedValue(
        new ForbiddenException(),
      );
      await expect(
        service.create('actor-1', 'tenant-1', { name: 'Denied', slug: 'AB' }),
      ).rejects.toThrow(ForbiddenException);
      expect(authorization.assertCanCreateVenue).toHaveBeenCalledWith(
        'actor-1',
        'tenant-1',
      );
      expect(repository.slugExists).not.toHaveBeenCalled();
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('creates a venue with a valid slug', async () => {
      const dto = {
        name: 'Cebu Pickleball Club',
        slug: 'cebu-club',
      };
      const createdVenue = createMockVenue();

      repository.slugExists.mockResolvedValue(false);
      repository.create.mockResolvedValue(createdVenue);

      const result = await service.create('actor-1', 'tenant-1', dto);

      expect(result.id).toBe('venue-1');
      expect(result.name).toBe('Cebu Pickleball Club');
      expect(repository.create).toHaveBeenCalledWith(
        'tenant-1',
        expect.objectContaining(dto),
        activityActor,
        expect.any(Function),
      );
    });

    it('throws BadRequestException for an invalid slug', async () => {
      const dto = {
        name: 'Bad Venue',
        slug: 'AB', // too short + uppercase
      };

      await expect(service.create('actor-1', 'tenant-1', dto)).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('throws BadRequestException for a reserved slug', async () => {
      const dto = {
        name: 'Admin Venue',
        slug: 'admin',
      };

      await expect(service.create('actor-1', 'tenant-1', dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws ConflictException when the slug already exists', async () => {
      const dto = {
        name: 'Duplicate Club',
        slug: 'cebu-club',
      };

      repository.slugExists.mockResolvedValue(true);

      await expect(service.create('actor-1', 'tenant-1', dto)).rejects.toThrow(
        ConflictException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it.each(['staff', 'owner'])(
      'refuses a status change from %s',
      async (role) => {
        repository.findById.mockResolvedValue(createMockVenue());
        repository.update.mockResolvedValue(
          createMockVenue({ status: 'INACTIVE' }),
        );
        authorization.assertPlatformAdmin.mockRejectedValue(
          new ForbiddenException(),
        );
        await expect(
          service.update(role, 'venue-1', { status: 'INACTIVE' }),
        ).rejects.toThrow(ForbiddenException);
        expect(repository.update).not.toHaveBeenCalled();
      },
    );
    it('refuses an explicit unchanged status so a stale request cannot reopen a concurrent close', async () => {
      repository.findById.mockResolvedValue(
        createMockVenue({ status: 'ACTIVE' }),
      );
      repository.update.mockResolvedValue(
        createMockVenue({ status: 'ACTIVE' }),
      );
      authorization.assertPlatformAdmin.mockRejectedValue(
        new ForbiddenException(),
      );
      await expect(
        service.update('owner', 'venue-1', {
          status: 'ACTIVE',
          name: 'Edited name',
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('lets a platform admin set status', async () => {
      repository.findById.mockResolvedValue(createMockVenue());
      repository.update.mockResolvedValue(
        createMockVenue({ status: 'INACTIVE' }),
      );
      await expect(
        service.update('admin', 'venue-1', { status: 'INACTIVE' }),
      ).resolves.toMatchObject({ status: 'INACTIVE' });
      expect(authorization.assertPlatformAdmin).toHaveBeenCalledWith('admin');
    });
    it('normalizes and persists editable onboarding fields', async () => {
      const existing = createMockVenue();
      repository.findById.mockResolvedValue(existing);
      repository.update.mockResolvedValue(
        createMockVenue({
          address: '12 Court Lane',
          courtSetting: 'INDOOR',
          amenities: ['Showers', 'Parking'],
          latitude: new Prisma.Decimal('10.315700'),
          longitude: new Prisma.Decimal('123.885400'),
          facebookUrl: 'https://facebook.com/northside',
        }),
      );
      const input = {
        address: ' 12 Court Lane ',
        courtSetting: 'INDOOR' as const,
        amenities: [' Showers ', 'SHOWERS', 'Parking'],
        latitude: 10.3157,
        longitude: 123.8854,
        facebookUrl: 'facebook.com/northside',
      };

      const result = await service.update('actor-1', 'venue-1', input);

      expect(result.address).toBe('12 Court Lane');
      expect(result.amenities).toEqual(['Showers', 'Parking']);
      expect(result.facebookUrl).toBe('https://facebook.com/northside');
      expect(repository.update).toHaveBeenCalledWith(
        'venue-1',
        'tenant-1',
        expect.objectContaining({
          address: '12 Court Lane',
          amenities: ['Showers', 'Parking'],
          facebookUrl: 'https://facebook.com/northside',
        }),
        activityActor,
        expect.any(Function),
      );
    });

    it('returns the INVALID_INPUT envelope for invalid editable fields', async () => {
      repository.findById.mockResolvedValue(createMockVenue());

      try {
        await service.update('actor-1', 'venue-1', {
          latitude: 91,
          longitude: 0,
        });
        throw new Error('Expected update to reject');
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(BadRequestException);
        expect((error as BadRequestException).getResponse()).toMatchObject({
          statusCode: 400,
          code: 'INVALID_INPUT',
          message: 'Latitude must be between -90 and 90.',
        });
      }
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('authorizes using the stored tenant and venue before validating or writing', async () => {
      repository.findById.mockResolvedValue(createMockVenue());
      authorization.assertCanManageVenue.mockRejectedValue(
        new ForbiddenException(),
      );
      await expect(
        service.update('actor-1', 'venue-1', { slug: 'AB' }),
      ).rejects.toThrow(ForbiddenException);
      expect(authorization.assertCanManageVenue).toHaveBeenCalledWith(
        'actor-1',
        'tenant-1',
        'venue-1',
      );
      expect(repository.slugExists).not.toHaveBeenCalled();
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('does not check permission for a missing resource', async () => {
      repository.findById.mockResolvedValue(null);
      await expect(service.update('actor-1', 'missing', {})).rejects.toThrow(
        NotFoundException,
      );
      expect(authorization.assertCanManageVenue).not.toHaveBeenCalled();
    });

    it('updates a venue', async () => {
      const existing = createMockVenue();
      const updated = createMockVenue({ name: 'Updated Club' });

      repository.findById.mockResolvedValue(existing);
      repository.update.mockResolvedValue(updated);

      const result = await service.update('actor-1', 'venue-1', {
        name: 'Updated Club',
      });

      expect(result.name).toBe('Updated Club');
      expect(repository.update).toHaveBeenCalledWith(
        'venue-1',
        'tenant-1',
        { name: 'Updated Club' },
        activityActor,
        expect.any(Function),
      );
    });

    it('throws NotFoundException when the venue does not exist', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.update('actor-1', 'nonexistent', { name: 'Updated Club' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('validates the new slug if it is being changed', async () => {
      const existing = createMockVenue();
      repository.findById.mockResolvedValue(existing);

      await expect(
        service.update('actor-1', 'venue-1', { slug: 'AB' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws ConflictException when updating to an already taken slug', async () => {
      const existing = createMockVenue();
      repository.findById.mockResolvedValue(existing);
      repository.slugExists.mockResolvedValue(true);

      await expect(
        service.update('actor-1', 'venue-1', { slug: 'taken-slug' }),
      ).rejects.toThrow(ConflictException);
    });

    it('skips slug validation when the slug is unchanged', async () => {
      const existing = createMockVenue({ slug: 'cebu-club' });
      const updated = createMockVenue({ name: 'Renamed' });

      repository.findById.mockResolvedValue(existing);
      repository.update.mockResolvedValue(updated);

      await service.update('actor-1', 'venue-1', {
        slug: 'cebu-club',
        name: 'Renamed',
      });

      expect(repository.slugExists).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('authorizes using the stored tenant and venue before deleting', async () => {
      repository.findById.mockResolvedValue(createMockVenue());
      authorization.assertCanEditTenant.mockRejectedValue(
        new ForbiddenException(),
      );
      await expect(service.delete('actor-1', 'venue-1')).rejects.toThrow(
        ForbiddenException,
      );
      expect(authorization.assertCanEditTenant).toHaveBeenCalledWith(
        'actor-1',
        'tenant-1',
      );
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it('does not check permission for a missing resource', async () => {
      repository.findById.mockResolvedValue(null);
      await expect(service.delete('actor-1', 'missing')).rejects.toThrow(
        NotFoundException,
      );
      expect(authorization.assertCanEditTenant).not.toHaveBeenCalled();
    });

    it('deletes an existing venue', async () => {
      const existing = createMockVenue();
      repository.findById.mockResolvedValue(existing);
      repository.delete.mockResolvedValue(existing);

      await service.delete('actor-1', 'venue-1');

      expect(repository.delete).toHaveBeenCalledWith(
        'venue-1',
        'tenant-1',
        activityActor,
        expect.any(Function),
      );
    });

    it('throws NotFoundException for an unknown venue', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete('actor-1', 'nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws ConflictException with a venue-specific message when the venue still has bookings', async () => {
      const existing = createMockVenue();
      repository.findById.mockResolvedValue(existing);
      repository.delete.mockRejectedValue(createForeignKeyViolationError());

      await expect(service.delete('actor-1', 'venue-1')).rejects.toThrow(
        ConflictException,
      );
      await expect(service.delete('actor-1', 'venue-1')).rejects.toThrow(
        /cannot delete/i,
      );
    });

    it('rethrows unrelated errors from delete', async () => {
      const existing = createMockVenue();
      repository.findById.mockResolvedValue(existing);
      const unrelatedError = new Error('connection lost');
      repository.delete.mockRejectedValue(unrelatedError);

      await expect(service.delete('actor-1', 'venue-1')).rejects.toThrow(
        'connection lost',
      );
    });
  });
});
