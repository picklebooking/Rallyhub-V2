import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateReservationDto } from './create-reservation.dto';

const item = {
  courtId: '00000000-0000-4000-8000-000000000000',
  start: '2026-12-01T10:00:00+08:00',
  durationHours: 1,
};
describe('CreateReservationDto nested shapes', () => {
  it('accepts a valid cart', () => {
    expect(
      validateSync(plainToInstance(CreateReservationDto, { items: [item] })),
    ).toHaveLength(0);
  });
  it('rejects an array masquerading as an item', () => {
    expect(
      validateSync(plainToInstance(CreateReservationDto, { items: [[]] }))
        .length,
    ).toBeGreaterThan(0);
  });
  it('rejects an array masquerading as Open Play options', () => {
    expect(
      validateSync(
        plainToInstance(CreateReservationDto, { items: [item], openPlay: [] }),
      ).length,
    ).toBeGreaterThan(0);
  });
});
