import type {
  CourtAvailability,
  PublicCourt,
  SlotState,
} from '@workspace/shared';
import {
  evaluateBookingRules,
  localParts,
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
  rates: {
    hourlyRate: string | null;
    eveningRate: string | null;
    eveningStartsAtMinute: number;
  };
}): CourtAvailability[] {
  const { date, timezone, now, rules, courts, occupied, rates } = args;
  const window = rules.weeklyWindows[weekday(date)];
  return courts.map((court) => {
    const result: CourtAvailability = {
      courtId: court.id,
      name: court.name,
      slots: [],
    };
    if (!window) return result;
    const endMinute =
      window.closesAtMinute +
      (window.closesAtMinute <= window.opensAtMinute ? 1440 : 0);
    for (
      let minute = Math.ceil(window.opensAtMinute / 60) * 60;
      minute < endMinute;
      minute += 60
    ) {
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
