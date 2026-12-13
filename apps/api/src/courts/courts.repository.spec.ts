import { jest } from '@jest/globals';
import type { PrismaService } from '../prisma/prisma.service';
import { CourtsRepository } from './courts.repository';

type MockFn = ReturnType<typeof jest.fn>;

function createMockPrismaService(): PrismaService {
  const db: Record<string, unknown> = {
    venue: {
      findUniqueOrThrow: jest
        .fn<() => Promise<unknown>>()
        .mockResolvedValue({ tenantId: 'tenant-1' }),
      findFirstOrThrow: jest
        .fn<() => Promise<unknown>>()
        .mockResolvedValue({ status: 'ACTIVE' }),
    },
    tenant: {
      update: jest
        .fn<() => Promise<unknown>>()
        .mockResolvedValue({ id: 'tenant-1' }),
    },
    court: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  db.$transaction = jest.fn((callback: (tx: unknown) => unknown) =>
    Promise.resolve(callback(db)),
  );
  return { db } as unknown as PrismaService;
}

const actor = {
  userId: 'user-1',
  name: 'Owner',
  email: 'owner@example.com',
  role: 'OWNER' as const,
};
const entry = {
  tenantId: 'tenant-1',
  action: 'COURT_UPDATED' as const,
  entityType: 'Entity',
  summary: 'Changed',
  before: { a: 1 },
  after: { a: 2 },
};

describe('CourtsRepository', () => {
  let repository: CourtsRepository;
  let prismaService: PrismaService;
  const activity = { record: jest.fn() };

  beforeEach(() => {
    prismaService = createMockPrismaService();
    activity.record.mockReset();
    repository = new CourtsRepository(prismaService, activity as never);
  });

  describe('findAllByVenue', () => {
    it('returns all courts for a venue ordered by createdAt desc', async () => {
      const mockCourts = [{ id: 'court-1' }, { id: 'court-2' }];
      (prismaService.db.court.findMany as MockFn).mockResolvedValue(mockCourts);

      const result = await repository.findAllByVenue('venue-1');

      expect(result).toEqual(mockCourts);
      expect(prismaService.db.court.findMany).toHaveBeenCalledWith({
        where: { venueId: 'venue-1' },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('findById', () => {
    it('returns a court by id', async () => {
      const mockCourt = { id: 'court-1', name: 'Court 1' };
      (prismaService.db.court.findUnique as MockFn).mockResolvedValue(
        mockCourt,
      );

      const result = await repository.findById('court-1');

      expect(result).toEqual(mockCourt);
      expect(prismaService.db.court.findUnique).toHaveBeenCalledWith({
        where: { id: 'court-1' },
      });
    });

    it('returns null when court is not found', async () => {
      (prismaService.db.court.findUnique as MockFn).mockResolvedValue(null);

      const result = await repository.findById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('creates a court under the given venue', async () => {
      const dto = { name: 'Court 1' };
      const mockCreated = {
        id: 'court-1',
        venueId: 'venue-1',
        ...dto,
      };
      (prismaService.db.court.create as MockFn).mockResolvedValue(mockCreated);

      const result = await repository.create(
        'venue-1',
        dto,
        actor,
        () => entry,
      );

      expect(result).toEqual(mockCreated);
      expect(prismaService.db.court.create).toHaveBeenCalledWith({
        data: {
          venueId: 'venue-1',
          name: 'Court 1',
        },
      });
      expect(activity.record).toHaveBeenCalledWith(
        prismaService.db,
        actor,
        entry,
      );
    });
  });

  describe('update', () => {
    it('updates a court by id', async () => {
      const dto = { name: 'Updated Court' };
      const mockUpdated = { id: 'court-1', name: 'Updated Court' };
      (prismaService.db.court.update as MockFn).mockResolvedValue(mockUpdated);

      const result = await repository.update(
        'court-1',
        'venue-1',
        () => dto,
        actor,
        () => entry,
      );

      expect(result).toEqual(mockUpdated);
      expect(prismaService.db.court.update).toHaveBeenCalledWith({
        where: { id: 'court-1', venueId: 'venue-1' },
        data: dto,
      });
      expect(activity.record).toHaveBeenCalledWith(
        prismaService.db,
        actor,
        entry,
      );
    });
  });

  describe('delete', () => {
    it('deletes a court by id', async () => {
      const mockDeleted = { id: 'court-1' };
      (prismaService.db.court.delete as MockFn).mockResolvedValue(mockDeleted);

      const result = await repository.delete(
        'court-1',
        'venue-1',
        actor,
        () => entry,
      );

      expect(result).toEqual(mockDeleted);
      expect(prismaService.db.court.delete).toHaveBeenCalledWith({
        where: { id: 'court-1', venueId: 'venue-1' },
      });
      expect(activity.record).toHaveBeenCalledWith(
        prismaService.db,
        actor,
        entry,
      );
    });
  });
});
