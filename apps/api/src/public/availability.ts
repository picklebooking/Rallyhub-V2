import type {
  CourtAvailability,
  PublicCourt,
  SlotState,
} from '@workspace/shared';
import {
  evaluateBookingRules,
  isMidnightFullDay,
  localParts,
  shiftDate,
  toInstant,
  weekday,
  type BookingRules,
  type LocalDate,
} from '../court-book/booking-rules';
import { priceHour } from '../court-book/pricing';

export type OccupiedRange = {
  courtId: string;
  start: Date;
  end: Date;
  kind: 'booked' | 'held' | 'openplay' | 'closed';
};

/** Maximum capacity of equal one-hour intervals on a single court. */
export function countOpenHours(startMinutes: readonly number[]): number {
  let next = -Infinity;
  let count = 0;
  for (const start of [...startMinutes].sort((a, b) => a - b)) {
    if (start < next) continue;
    count += 1;
    next = start + 60;
  }
  return count;
}

export function availabilityWindow(
  date: LocalDate,
  rules: BookingRules,
  includeNextDay = false,
): { startMinute: number; endMinute: number } | null {
  const window = rules.weeklyWindows[weekday(date)];
  if (!window) return null;
  const { opensAtMinute, closesAtMinute } = window;
  const endMinute =
    closesAtMinute + (closesAtMinute <= opensAtMinute ? 1440 : 0);
  // Enough of the following day to finish a booking that starts at 11 PM.
  const tailMinutes =
    includeNextDay &&
    isMidnightFullDay(window) &&
    isMidnightFullDay(rules.weeklyWindows[weekday(shiftDate(date, 1))])
      ? (rules.maxDurationHours - 1) * 60 +
        (rules.startAlignment === 'HALF_HOUR' ? 30 : 0)
      : 0;
  return { startMinute: opensAtMinute, endMinute: endMinute + tailMinutes };
}

/** Keep venue wall time and its offset in the contract, including midnight tails. */
function offsetIso(instant: Date, timezone: string): string {
  const p = localParts(instant, timezone);
  const wall = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
    p.millisecond,
  );
  const offset = Math.round((wall - instant.getTime()) / 60_000);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:00${offset >= 0 ? '+' : '-'}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
}

export function computeDayAvailability(args: {
  date: LocalDate;
  timezone: string;
  now: Date;
  rules: BookingRules;
  courts: PublicCourt[];
  occupied: OccupiedRange[];
  window?: ReturnType<typeof availabilityWindow>;
  rates: {
    hourlyRate: string | null;
    eveningRate: string | null;
    eveningStartsAtMinute: number;
  };
}): CourtAvailability[] {
  const { date, timezone, now, rules, courts, occupied, rates } = args;
  const window =
    args.window === undefined ? availabilityWindow(date, rules) : args.window;
  return courts.map((court) => {
    const result: CourtAvailability = {
      courtId: court.id,
      name: court.name,
      slots: [],
    };
    if (!window) return result;
    const step = rules.startAlignment === 'HALF_HOUR' ? 30 : 60;
    for (
      let minute = Math.ceil(window.startMinute / step) * step;
      minute < window.endMinute;
      minute += step
    ) {
      // Hourly venues retain their existing final closed tile.
      if (step === 30 && minute + 60 > window.endMinute) break;
      const start = toInstant(date, minute, timezone);
      const end = new Date(+start + 3_600_000);
      let state: SlotState;
      if (+start <= +now) state = 'past';
      else if (court.status !== 'ACTIVE') state = 'closed';
      else {
        const overlap = occupied.find(
          (row) =>
            row.courtId === court.id && row.start < end && row.end > start,
        );
        state =
          overlap?.kind ??
          (evaluateBookingRules({
            start,
            // Availability describes one selectable hour. Minimum duration is
            // enforced after the user has assembled a run and again on create.
            durationHours: 1,
            now,
            timeZone: timezone,
            rules: { ...rules, minDurationHours: 1 },
          })
            ? 'closed'
            : 'available');
      }
      result.slots.push({
        start: offsetIso(start, timezone),
        startMinute: minute,
        state,
        price:
          rates.hourlyRate === null
            ? null
            : priceHour({
                ...rates,
                hourlyRate: rates.hourlyRate,
                startMinute: minute,
              }),
      });
    }
    return result;
  });
}
