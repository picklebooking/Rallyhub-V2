import { Prisma } from '../generated/prisma/client';

type Rates = {
  hourlyRate: string;
  eveningRate: string | null;
  eveningStartsAtMinute: number;
};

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
