import { BadRequestException } from '@nestjs/common';
import {
  shiftDate,
  toInstant,
  type LocalDate,
} from '../court-book/booking-rules';

const DAY_MS = 86_400_000;

export type VenueDateRange = {
  dates: LocalDate[];
  start: Date;
  end: Date;
};

function parseLocalDate(value: string): LocalDate {
  const [year, month, day] = value.split('-').map(Number);
  return { year, month, day };
}

export function resolveVenueDateRange(
  from: string,
  to: string,
  timezone: string,
): VenueDateRange {
  if (to < from) throw new BadRequestException('to must be on or after from');
  const first = parseLocalDate(from);
  const last = parseLocalDate(to);
  const count =
    (Date.UTC(last.year, last.month - 1, last.day) -
      Date.UTC(first.year, first.month - 1, first.day)) /
      DAY_MS +
    1;
  if (count > 14)
    throw new BadRequestException('Date range cannot exceed 14 days');

  const dates = Array.from({ length: count }, (_, index) =>
    shiftDate(first, index),
  );
  return {
    dates,
    start: toInstant(first, 0, timezone),
    end: toInstant(shiftDate(last, 1), 0, timezone),
  };
}
