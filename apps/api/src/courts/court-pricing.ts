import { BadRequestException } from '@nestjs/common';

type Value = { toString(): string } | null | undefined;
type Pricing = { isPremium: boolean; hourlyRate: Value; eveningRate: Value };
type Change = {
  isPremium?: boolean;
  hourlyRate?: string | null;
  eveningRate?: string | null;
};

/**
 * The rate fields to write after a change: only premium courts keep their own
 * rates, and an evening rate needs a day rate to go with it.
 */
export function courtPricingChange(current: Pricing, change: Change): Change {
  const isPremium = change.isPremium ?? current.isPremium;
  if (!isPremium) {
    return change.isPremium === undefined &&
      change.hourlyRate === undefined &&
      change.eveningRate === undefined
      ? {}
      : { isPremium, hourlyRate: null, eveningRate: null };
  }
  const hourlyRate =
    change.hourlyRate === undefined ? current.hourlyRate : change.hourlyRate;
  const eveningRate =
    change.eveningRate === undefined ? current.eveningRate : change.eveningRate;
  if (eveningRate != null && hourlyRate == null)
    throw new BadRequestException(
      'Set the court’s hourly rate before its evening rate.',
    );
  return change;
}
