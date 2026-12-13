import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateHostedGameDto } from './dto/create-hosted-game.dto';
import { randomUUID } from 'node:crypto';
describe('Hosted game input', () => {
  it.each([1, 65])('rejects invalid capacity %s', async (capacity) => {
    const errors = await validate(
      plainToInstance(CreateHostedGameDto, {
        courtId: randomUUID(),
        start: '2027-01-01T08:00:00Z',
        durationHours: 1,
        capacity,
        isPublic: true,
      }),
    );
    expect(errors.some((e) => e.property === 'capacity')).toBe(true);
  });
  it('accepts the lowest capacity and maximum duration', async () => {
    expect(
      await validate(
        plainToInstance(CreateHostedGameDto, {
          courtId: randomUUID(),
          start: '2027-01-01T08:00:00Z',
          durationHours: 24,
          capacity: 2,
          isPublic: false,
        }),
      ),
    ).toHaveLength(0);
  });
});
