import { jest } from '@jest/globals';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { SaveVenueClosureRequest } from '@workspace/shared';
import type { Prisma, VenueClosure } from '../generated/prisma/client';
import { AuthorizationService } from '../authorization/authorization.service';
import { VenueClosuresRepository } from './venue-closures.repository';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { VenueClosuresService } from './venue-closures.service';

describe('VenueClosuresService transaction policy', () => {
  const input: SaveVenueClosureRequest = {
    scope: 'COURTS',
    courtIds: ['court'],
    reason: 'MAINTENANCE',
    localDate: '2099-01-01',
    allDay: true,
  };
  const row: VenueClosure = {
    id: 'closure',
    venueId: 'venue',
    ...input,
    note: null,
    startsAt: new Date('2099-01-01T00:00:00Z'),
    endsAt: new Date('2099-01-02T00:00:00Z'),
    createdById: 'actor',
    updatedById: 'actor',
    createdAt: new Date(),
    updatedAt: new Date(),
    removedAt: null,
  };
  const tx = {} as Prisma.TransactionClient;
  let service: VenueClosuresService;
  let events: string[];
  const authorize = jest.fn<AuthorizationService['assertCanManageVenue']>();
  const repository = {
    findVenue: jest.fn<VenueClosuresRepository['findVenue']>(),
    transaction: jest.fn<VenueClosuresRepository['transaction']>(),
    lockCourts: jest.fn<VenueClosuresRepository['lockCourts']>(),
    findBlockingBookings:
      jest.fn<VenueClosuresRepository['findBlockingBookings']>(),
    create: jest.fn<VenueClosuresRepository['create']>(),
    findClosure: jest.fn<VenueClosuresRepository['findClosure']>(),
    update: jest.fn<VenueClosuresRepository['update']>(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    events = [];
    authorize.mockResolvedValue(undefined);
    repository.findVenue.mockResolvedValue({
      id: 'venue',
      tenantId: 'tenant',
      name: 'Venue',
      timezone: 'UTC',
      courts: [{ id: 'court', name: 'Court 1' }],
    });
    repository.transaction.mockImplementation(
      async <T>(work: (client: Prisma.TransactionClient) => Promise<T>) => {
        events.push('begin');
        const result = await work(tx);
        events.push('commit');
        return result;
      },
    );
    repository.lockCourts.mockImplementation(() => {
      events.push('lock');
      return Promise.resolve();
    });
    repository.findBlockingBookings.mockImplementation(() => {
      events.push('check');
      return Promise.resolve([]);
    });
    repository.create.mockImplementation(() => {
      events.push('write');
      return Promise.resolve(row);
    });
    repository.findClosure.mockResolvedValue(row);
    const module = await Test.createTestingModule({
      providers: [
        VenueClosuresService,
        { provide: VenueClosuresRepository, useValue: repository },
        {
          provide: AuthorizationService,
          useValue: { assertCanManageVenue: authorize },
        },
        {
          provide: ActivityLogService,
          useValue: {
            resolveActor: () =>
              Promise.resolve({
                userId: 'actor',
                name: 'Actor',
                email: null,
                role: 'OWNER',
              }),
            record: () => {
              events.push('audit');
              return Promise.resolve();
            },
          },
        },
      ],
    }).compile();
    service = module.get(VenueClosuresService);
  });

  it('authorizes, locks, checks and writes in the same transaction', async () => {
    const result = await service.create('venue', 'actor', input);
    expect(authorize).toHaveBeenCalledWith('actor', 'tenant', 'venue');
    expect(events).toEqual([
      'begin',
      'lock',
      'check',
      'write',
      'audit',
      'commit',
    ]);
    expect(repository.lockCourts.mock.calls[0]?.[0]).toBe(tx);
    expect(repository.findBlockingBookings.mock.calls[0]?.[0]).toBe(tx);
    expect(repository.create.mock.calls[0]?.[0]).toBe(tx);
    expect(result.startsAt).toBe(row.startsAt.toISOString());
  });

  it('rejects an unauthorized actor before entering a transaction', async () => {
    authorize.mockRejectedValue(new ForbiddenException());
    await expect(
      service.create('venue', 'actor', input),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.transaction).not.toHaveBeenCalled();
  });

  it('rejects conflicting bookings without writing or committing', async () => {
    repository.findBlockingBookings.mockResolvedValue([
      { referenceId: 'booking', reservation: null },
    ]);
    await expect(
      service.create('venue', 'actor', input),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repository.create).not.toHaveBeenCalled();
    expect(events).not.toContain('commit');
  });

  it.each(['update', 'remove'] as const)(
    'rejects %s of past closures inside the transaction',
    async (action) => {
      repository.findClosure.mockResolvedValue({
        ...row,
        endsAt: new Date('2000-01-01'),
      });
      const operation =
        action === 'update'
          ? service.update('venue', 'closure', 'actor', input)
          : service.remove('venue', 'closure', 'actor');
      await expect(operation).rejects.toBeInstanceOf(ConflictException);
      expect(repository.update).not.toHaveBeenCalled();
      expect(events).toEqual(['begin', 'lock']);
    },
  );
});
