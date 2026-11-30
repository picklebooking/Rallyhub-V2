import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateVenueDto } from './create-venue.dto';
import { UpdateVenueDto } from './update-venue.dto';

function errors(value: object): string[] {
  return validateSync(plainToInstance(UpdateVenueDto, value)).map(
    (e) => e.property,
  );
}

describe('venue image fields', () => {
  it('rejects storage keys', () => {
    expect(errors({ coverImage: 'venues/venue-1/cover/x.jpg' })).toContain(
      'coverImage',
    );
    expect(errors({ logo: 'qr/venue-1/x.png' })).toContain('logo');
  });

  it('rejects non-https links', () => {
    expect(errors({ coverImage: 'http://example.com/a.jpg' })).toContain(
      'coverImage',
    );
  });

  it('accepts https links and omitted values', () => {
    expect(errors({ coverImage: 'https://example.com/a.jpg' })).toEqual([]);
    expect(errors({})).toEqual([]);
  });

  it('applies the same rule on create', () => {
    const dto = plainToInstance(CreateVenueDto, {
      name: 'A',
      slug: 'abc',
      logo: 'venues/v/logo/x.png',
    });
    expect(validateSync(dto).map((e) => e.property)).toContain('logo');
  });
});
