import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import type { ReservationResponse } from '@workspace/shared';
import { ReservationsService } from '../reservations/reservations.service';
import { CourtBookService } from './court-book.service';

const owner = {
  id: 'caller',
  email: 'caller@example.com',
  emailVerified: false,
};
const payload = {
  date: '2026-12-01T02:00:00Z',
  courtId: 'court',
  rentDuration: 2,
  isOpenPlay: false,
};
describe('CourtBookService compatibility adapter', () => {
  const create = jest.fn<ReservationsService['create']>();
  const service = new CourtBookService({
    create,
  } as unknown as ReservationsService);
  beforeEach(() => {
    create.mockReset();
    create.mockResolvedValue({
      reference: 'REF',
      status: 'AWAITING_PAYMENT',
      openPlay: null,
    } as ReservationResponse);
  });
  it('delegates to reservations with session ownership and returns the legacy response shape', async () => {
    const result = await service.createBookingRoute(
      'venue',
      Object.assign({ email: 'spoof@example.com' }, payload),
      owner,
    );
    expect(create).toHaveBeenCalledWith(
      'venue',
      { items: [{ courtId: 'court', start: payload.date, durationHours: 2 }] },
      owner,
    );
    expect(result.bookingReferenceID).toBe('REF');
    expect(result.bookingId).toBeUndefined();
    expect(result.openPlayJoinToken).toBeUndefined();
  });
  it.each([{ openPlayCapacity: 4 }, { isOpenPlayPublic: true }])(
    'rejects private Open Play options %j before reserving',
    async (extra) => {
      await expect(
        service.createBookingRoute('venue', { ...payload, ...extra }, owner),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(create).not.toHaveBeenCalled();
    },
  );
  it('preserves Open Play options and maps its booking and invite token', async () => {
    create.mockResolvedValue({
      reference: 'REF',
      openPlay: { bookingId: 'booking', joinToken: 'token' },
    } as ReservationResponse);
    const result = await service.createBookingRoute(
      'venue',
      {
        ...payload,
        isOpenPlay: true,
        openPlayCapacity: 6,
        isOpenPlayPublic: true,
      },
      owner,
    );
    expect(create).toHaveBeenCalledWith(
      'venue',
      {
        items: [{ courtId: 'court', start: payload.date, durationHours: 2 }],
        openPlay: { capacity: 6, isPublic: true },
      },
      owner,
    );
    expect(result).toMatchObject({
      bookingReferenceID: 'REF',
      bookingId: 'booking',
      openPlayJoinToken: 'token',
    });
  });
  it('propagates the reservation error without providing another booking path', async () => {
    const error = new Error('rejected');
    create.mockRejectedValue(error);
    await expect(
      service.createBookingRoute('venue', payload, owner),
    ).rejects.toBe(error);
  });
});
