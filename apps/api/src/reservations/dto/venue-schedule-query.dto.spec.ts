import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { VenueScheduleQueryDto } from './venue-schedule-query.dto';

describe('Schedule cancelled toggle query', () => {
  const range = { from: '2030-01-01', to: '2030-01-02' };
  it.each(['true', 'false'])('parses %s', (includeCancelled) => {
    const dto = plainToInstance(VenueScheduleQueryDto, {
      ...range,
      includeCancelled,
    });
    expect(validateSync(dto)).toHaveLength(0);
    expect(dto.includeCancelled).toBe(includeCancelled === 'true');
  });
  it('rejects nonboolean values', () => {
    expect(
      validateSync(
        plainToInstance(VenueScheduleQueryDto, {
          ...range,
          includeCancelled: 'maybe',
        }),
      ).length,
    ).toBeGreaterThan(0);
  });
});
