import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { SaveEquipmentDto } from './save-equipment.dto';

const valid = {
  name: 'Pro paddle',
  description: 'Graphite face',
  price: '150.50',
  quantity: 6,
  isActive: true,
};

function errors(input: Record<string, unknown>): string[] {
  return validateSync(plainToInstance(SaveEquipmentDto, input)).map(
    (error) => error.property,
  );
}

describe('SaveEquipmentDto', () => {
  it('accepts a valid item and trims the name', () => {
    expect(errors(valid)).toEqual([]);
    expect(
      plainToInstance(SaveEquipmentDto, { ...valid, name: '  Pro   paddle ' })
        .name,
    ).toBe('Pro paddle');
    expect(errors({ ...valid, price: '0' })).toEqual([]);
    expect(errors({ ...valid, quantity: 0, description: undefined })).toEqual(
      [],
    );
  });

  it.each([
    [{ name: '   ' }, 'name'],
    [{ name: 'x'.repeat(81) }, 'name'],
    [{ price: '-1' }, 'price'],
    [{ price: 'abc' }, 'price'],
    [{ price: '1.005' }, 'price'],
    [{ price: 12 }, 'price'],
    [{ quantity: 1.5 }, 'quantity'],
    [{ quantity: -1 }, 'quantity'],
    [{ quantity: '3' }, 'quantity'],
    [{ isActive: 'yes' }, 'isActive'],
    [{ description: 'x'.repeat(281) }, 'description'],
  ])('rejects %j with a field error on %s', (patch, field) => {
    expect(errors({ ...valid, ...patch })).toEqual([field]);
  });
});
