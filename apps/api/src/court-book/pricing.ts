import { Prisma } from '../generated/prisma/client';

type Rates = {
  hourlyRate: string;
  eveningRate: string | null;
  eveningStartsAtMinute: number;
};

type CourtPricing = {
  isPremium?: boolean;
  hourlyRate?: Prisma.Decimal | string | null;
  eveningRate?: Prisma.Decimal | string | null;
};

/** A premium court with its own rate replaces the venue's; every other court charges the venue's. */
export function courtRates(venue: Rates, court?: CourtPricing | null): Rates {
  if (!court?.isPremium || court.hourlyRate == null) return venue;
  return {
    hourlyRate: new Prisma.Decimal(court.hourlyRate).toFixed(2),
    eveningRate:
      court.eveningRate == null
        ? null
        : new Prisma.Decimal(court.eveningRate).toFixed(2),
    eveningStartsAtMinute: venue.eveningStartsAtMinute,
  };
}

export function priceHour(args: Rates & { startMinute: number }): string {
  const minute = ((args.startMinute % 1440) + 1440) % 1440;
  return new Prisma.Decimal(
    minute >= args.eveningStartsAtMinute
      ? (args.eveningRate ?? args.hourlyRate)
      : args.hourlyRate,
  ).toFixed(2);
}

export function priceBooking(
  args: Rates & { startMinuteOfDay: number; durationHours: number },
): string {
  let total = new Prisma.Decimal(0);
  for (let hour = 0; hour < args.durationHours; hour++) {
    total = total.plus(
      priceHour({ ...args, startMinute: args.startMinuteOfDay + hour * 60 }),
    );
  }
  return total.toFixed(2);
}
