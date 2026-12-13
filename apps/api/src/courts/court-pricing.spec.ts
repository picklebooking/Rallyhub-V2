import { BadRequestException } from '@nestjs/common';
import { courtPricingChange } from './court-pricing';

const standard = { isPremium: false, hourlyRate: null, eveningRate: null };
const premium = { isPremium: true, hourlyRate: '1200', eveningRate: '1500' };

describe('courtPricingChange', () => {
  it('leaves pricing alone when the change does not mention it', () => {
    expect(courtPricingChange(standard, {})).toEqual({});
    expect(courtPricingChange(premium, {})).toEqual({});
  });

  it('clears own rates when a court stops being premium', () => {
    expect(courtPricingChange(premium, { isPremium: false })).toEqual({
      isPremium: false,
      hourlyRate: null,
      eveningRate: null,
    });
  });

  it('never stores rates on a standard court', () => {
    expect(courtPricingChange(standard, { hourlyRate: '999' })).toEqual({
      isPremium: false,
      hourlyRate: null,
      eveningRate: null,
    });
  });

  it('keeps the rates given for a premium court', () => {
    const change = { isPremium: true, hourlyRate: '1200', eveningRate: null };
    expect(courtPricingChange(standard, change)).toEqual(change);
  });

  it('refuses an evening rate without a day rate', () => {
    expect(() =>
      courtPricingChange(standard, { isPremium: true, eveningRate: '1500' }),
    ).toThrow(BadRequestException);
    expect(() => courtPricingChange(premium, { hourlyRate: null })).toThrow(
      BadRequestException,
    );
  });
});
