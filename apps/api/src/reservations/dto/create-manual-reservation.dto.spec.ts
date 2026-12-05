import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateManualReservationDto } from './create-manual-reservation.dto';

const body = {
  courtId: '00000000-0000-4000-8000-000000000000',
  start: '2026-12-10T10:00:00+08:00',
  durationHours: 1,
  guestName: ' Guest ',
  guestPhone: ' 123 ',
  paidAtCounter: false,
};
describe('CreateManualReservationDto', () => {
  it('accepts a valid body and trims guest strings', () => {
    const dto = plainToInstance(CreateManualReservationDto, body);
    expect(validateSync(dto)).toHaveLength(0);
    expect(dto.guestName).toBe('Guest');
    expect(dto.guestPhone).toBe('123');
  });
  it.each(['', '   '])(
    'treats a blank phone (%j) as not given',
    (guestPhone) => {
      const dto = plainToInstance(CreateManualReservationDto, {
        ...body,
        guestPhone,
      });
      expect(validateSync(dto)).toHaveLength(0);
      expect(dto.guestPhone).toBeUndefined();
    },
  );
  it.each([
    { guestName: '' },
    { guestName: '   ' },
    { guestName: 'x'.repeat(101) },
    { guestPhone: 'x'.repeat(33) },
    { courtId: 'bad' },
    { start: '2026-12-10T10:00:00' },
    { durationHours: 0 },
    { durationHours: 1.5 },
    { durationHours: 25 },
    { paidAtCounter: 'false' },
    { paidAtCounter: undefined },
  ])('rejects invalid fields %j', (patch) => {
    expect(
      validateSync(
        plainToInstance(CreateManualReservationDto, { ...body, ...patch }),
      ).length,
    ).toBeGreaterThan(0);
  });
});
