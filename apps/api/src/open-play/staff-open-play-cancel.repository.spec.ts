import { jest } from '@jest/globals';
import { StaffOpenPlayCancelRepository } from './staff-open-play-cancel.repository';
const actor = {
  userId: 'staff',
  name: 'Staff',
  email: null,
  role: 'STAFF' as const,
};
describe('Staff cancellation', () => {
  function setup(hosted = false, cancelled = false) {
    const row = {
      id: 'booking',
      courtId: 'court',
      reservationId: 'reservation',
      venueId: 'venue',
      isActive: true,
      isOpenPlay: true,
      openPlayCancelledAt: cancelled ? new Date() : null,
      isVenueHosted: hosted,
      bookDate: new Date(Date.now() + 86400000),
      referenceId: 'ref',
      court: { name: 'Court' },
    };
    const mock = () => jest.fn<(...args: unknown[]) => Promise<unknown>>();
    const tx = {
      court: { updateMany: mock().mockResolvedValue({ count: 1 }) },
      courtBooking: {
        findFirst: mock().mockResolvedValue(row),
        updateMany: mock().mockResolvedValue({ count: 1 }),
      },
      reservation: {
        updateMany: mock(),
        findFirst: mock().mockResolvedValue({ status: 'CONFIRMED' }),
      },
      venue: {
        findFirstOrThrow: mock().mockResolvedValue({
          name: 'Club',
          timezone: 'Asia/Manila',
        }),
      },
      openPlaySeat: {
        findMany: mock().mockResolvedValue([
          { user: { email: 'player@example.test' } },
        ]),
        deleteMany: mock(),
      },
      courtSchedule: { updateMany: mock() },
    };
    const activity = { record: mock() };
    const repository = new StaffOpenPlayCancelRepository(
      {
        db: {
          $transaction: async (work: (tx: unknown) => Promise<unknown>) =>
            work(tx),
        },
      } as never,
      activity as never,
    );
    return { repository, tx, activity };
  }
  it('player game keeps reservation and court occupancy while revoking seats and token', async () => {
    const { repository, tx, activity } = setup();
    const result = await repository.cancel('venue', 'tenant', 'booking', actor);
    expect(result.emails).toEqual(['player@example.test']);
    expect(tx.courtBooking.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          openPlayCancelledAt: expect.any(Date) as unknown,
          openPlayJoinToken: null,
          isOpenPlayPublic: false,
        }) as unknown,
      }),
    );
    expect(tx.courtSchedule.updateMany).not.toHaveBeenCalled();
    expect(tx.reservation.updateMany).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'CANCELLED' }) as unknown,
      }),
    );
    expect(tx.openPlaySeat.deleteMany).toHaveBeenCalled();
    expect(activity.record).toHaveBeenCalledTimes(1);
  });
  it('hosted game also frees schedules and cancels reservation', async () => {
    const { repository, tx } = setup(true);
    await repository.cancel('venue', 'tenant', 'booking', actor);
    expect(tx.reservation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'CANCELLED' }) as unknown,
      }),
    );
    expect(tx.courtSchedule.updateMany).toHaveBeenCalled();
  });
  it('second cancellation cannot notify or delete seats again', async () => {
    const { repository, tx } = setup(false, true);
    await expect(
      repository.cancel('venue', 'tenant', 'booking', actor),
    ).rejects.toThrow();
    expect(tx.openPlaySeat.findMany).not.toHaveBeenCalled();
    expect(tx.openPlaySeat.deleteMany).not.toHaveBeenCalled();
  });
});
