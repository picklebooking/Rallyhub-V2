import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ListVenueReservationsDto } from './reservation-payment.dto';

describe('Reservation list filters', () => {
  it.each(['true', 'false'])('parses completed=%s strictly', (value) => {
    const dto = plainToInstance(ListVenueReservationsDto, { completed: value });
    expect(validateSync(dto)).toHaveLength(0);
    expect(dto.completed).toBe(value === 'true');
  });
  it.each([{ completed: 'maybe' }, { courtId: 'bad' }])(
    'rejects invalid query %j',
    (query) => {
      expect(
        validateSync(plainToInstance(ListVenueReservationsDto, query)).length,
      ).toBeGreaterThan(0);
    },
  );
});
