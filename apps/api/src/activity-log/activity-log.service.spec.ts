import { jest } from '@jest/globals';
import type { Prisma } from '../generated/prisma/client';
import { ACTIVITY_ACTIONS } from './activity-log.actions';
import type { AuthorizationRepository } from '../authorization/authorization.repository';
import type { PrismaService } from '../prisma/prisma.service';
import type { ActivityLogExportSettings } from './activity-log-export-settings';
import type { ActivityLogRepository } from './activity-log.repository';
import { ActivityLogService } from './activity-log.service';
import type { ActivityActor } from './activity-log.types';

const actor: ActivityActor = {
  userId: 'u1',
  name: 'Ana',
  email: 'ana@example.com',
  role: 'STAFF',
};
const tx = {} as Prisma.TransactionClient;

function build(facts: {
  name: string;
  email: string;
  isPlatformAdmin: boolean;
  memberships: { role: 'OWNER' | 'STAFF'; venueId: string | null }[];
}) {
  const insert = jest
    .fn<(tx: unknown, row: { summary: string }) => Promise<void>>()
    .mockResolvedValue(undefined);
  const repository = {
    insert,
    findActorFacts: jest
      .fn<() => Promise<typeof facts>>()
      .mockResolvedValue(facts),
  } as unknown as ActivityLogRepository;
  const authorization = {} as AuthorizationRepository;
  return {
    service: new ActivityLogService(
      repository,
      authorization,
      {} as PrismaService,
      {} as ActivityLogExportSettings,
    ),
    insert,
  };
}

describe('ActivityLogService.record', () => {
  it('inserts the given fields with the actor snapshot', async () => {
    const { service, insert } = build({
      name: 'x',
      email: 'x',
      isPlatformAdmin: false,
      memberships: [],
    });
    await service.record(tx, actor, {
      tenantId: 't1',
      venueId: 'v1',
      action: ACTIVITY_ACTIONS.PAYMENT_CONFIRMED,
      entityType: 'Reservation',
      entityId: 'r1',
      entityLabel: 'RH-1',
      summary: 'Confirmed payment',
      after: { status: 'CONFIRMED' },
    });
    expect(insert).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        tenantId: 't1',
        venueId: 'v1',
        actorId: 'u1',
        actorName: 'Ana',
        actorEmail: 'ana@example.com',
        actorRole: 'STAFF',
        action: 'PAYMENT_CONFIRMED',
        entityType: 'Reservation',
        entityId: 'r1',
        entityLabel: 'RH-1',
        summary: 'Confirmed payment',
        after: { status: 'CONFIRMED' },
      }),
    );
  });

  it('truncates a 300 character summary to 200', async () => {
    const { service, insert } = build({
      name: 'x',
      email: 'x',
      isPlatformAdmin: false,
      memberships: [],
    });
    await service.record(tx, actor, {
      tenantId: 't1',
      action: ACTIVITY_ACTIONS.PAYMENT_REJECTED,
      entityType: 'Reservation',
      summary: 'a'.repeat(300),
    });
    const row = insert.mock.calls[0][1];
    expect(row.summary).toHaveLength(200);
  });
});

describe('ActivityLogService.resolveActor', () => {
  it('returns OWNER for a tenant-wide owner', async () => {
    const { service } = build({
      name: 'Olive',
      email: 'o@example.com',
      isPlatformAdmin: false,
      memberships: [{ role: 'OWNER', venueId: null }],
    });
    await expect(service.resolveActor('u1', 't1')).resolves.toEqual({
      userId: 'u1',
      name: 'Olive',
      email: 'o@example.com',
      role: 'OWNER',
    });
  });

  it('returns STAFF for a venue-scoped member', async () => {
    const { service } = build({
      name: 'Sam',
      email: 's@example.com',
      isPlatformAdmin: false,
      memberships: [{ role: 'STAFF', venueId: 'v1' }],
    });
    expect((await service.resolveActor('u1', 't1')).role).toBe('STAFF');
  });

  it('returns PLATFORM_ADMIN ahead of any membership', async () => {
    const { service } = build({
      name: 'Pat',
      email: 'p@example.com',
      isPlatformAdmin: true,
      memberships: [{ role: 'STAFF', venueId: 'v1' }],
    });
    expect((await service.resolveActor('u1', 't1')).role).toBe(
      'PLATFORM_ADMIN',
    );
  });

  it('systemActor has no user id', () => {
    const { service } = build({
      name: 'x',
      email: 'x',
      isPlatformAdmin: false,
      memberships: [],
    });
    expect(service.systemActor()).toEqual({
      userId: null,
      name: 'System',
      email: null,
      role: 'SYSTEM',
    });
  });
});

describe('ActivityLogService.exportCsv', () => {
  it('returns no CSV when the export entry cannot be written', async () => {
    const repository = {
      list: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
      findActorFacts: jest.fn<() => Promise<unknown>>().mockResolvedValue({
        name: 'Ana',
        email: 'a@example.com',
        isPlatformAdmin: false,
        memberships: [{ role: 'OWNER', venueId: null }],
      }),
    } as unknown as ActivityLogRepository;
    const authorization = {
      getActivityScope: jest
        .fn<() => Promise<{ venueIds: 'ALL' }>>()
        .mockResolvedValue({ venueIds: 'ALL' }),
    } as unknown as AuthorizationRepository;
    const prisma = {
      db: {
        $transaction: jest
          .fn<() => Promise<void>>()
          .mockRejectedValue(new Error('insert failed')),
      },
    } as unknown as PrismaService;
    const settings = { limit: 10 } as unknown as ActivityLogExportSettings;
    const service = new ActivityLogService(
      repository,
      authorization,
      prisma,
      settings,
    );
    await expect(service.exportCsv('u1', 't1', {})).rejects.toThrow(
      'insert failed',
    );
  });
});
