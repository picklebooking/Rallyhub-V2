import { jest } from '@jest/globals';

import { ReservationTransitionsRepository } from './reservation-transitions.repository';

// Monday 2030-01-07 in Manila; the venue's Monday grid starts at :30.
const manila = (time: string) => new Date(`2030-01-07T${time}:00+08:00`);

function markPaid(source: 'ONLINE' | 'MANUAL', start: string, opens: number) {
  const record = {
    id: 'reservation-1',
    venueId: 'venue-1',
    source,
    status: 'AWAITING_PAYMENT',
    holdExpiresAt: null,
    proofReceiptKey: null,
    schedules: [
      {
        courtId: 'court-1',
        bookedDate: manila(start),
        dateTimeVacant: new Date(manila(start).getTime() + 3_600_000),
        hoursBooked: 1,
      },
    ],
  };
  const tx = {
    reservation: {
      findUniqueOrThrow: jest.fn(() => Promise.resolve(record)),
      updateMany: jest.fn(() => Promise.resolve({ count: 1 })),
    },
    court: {
      findMany: jest.fn(() => Promise.resolve([{ id: 'court-1' }])),
      updateMany: jest.fn(() => Promise.resolve({ count: 1 })),
    },
    reservationEquipment: { findMany: jest.fn(() => Promise.resolve([])) },
    venue: {
      findUniqueOrThrow: jest.fn(() =>
        Promise.resolve({
          timezone: 'Asia/Manila',
          bookingSettings: {
            horizonDays: 36500,
            minDurationHours: 1,
            maxDurationHours: 8,
            startAlignment: 'HOUR',
            openingHours: [
              {
                weekday: 'MONDAY',
                opensAtMinute: opens,
                closesAtMinute: 1320,
                isOpen24Hours: false,
              },
            ],
          },
        }),
      ),
    },
    courtSchedule: { count: jest.fn(() => Promise.resolve(0)) },
    venueClosure: { count: jest.fn(() => Promise.resolve(0)) },
  };
  const prisma = {
    db: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
  };
  return new ReservationTransitionsRepository(
    prisma as never,
    {} as never,
  ).mutate('reservation-1', { kind: 'mark-paid' });
}

describe('payment recheck of an existing booking', () => {
  it.each([
    ['ONLINE', '08:00', 450],
    ['MANUAL', '07:00', 390],
  ] as const)(
    'keeps a %s %s start booked before the grid moved',
    async (source, start, opens) => {
      await expect(markPaid(source, start, opens)).resolves.toMatchObject({
        kind: 'UPDATED',
      });
    },
  );

  it('still rejects a start outside opening hours', async () => {
    await expect(markPaid('ONLINE', '07:00', 450)).resolves.toEqual({
      kind: 'RULE_VIOLATION',
      code: 'OUTSIDE_OPENING_HOURS',
    });
  });
});
