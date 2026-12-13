import { localParts } from '../court-book/booking-rules';

export type CsvRow = {
  reference: string;
  status: string;
  source: string;
  name: string;
  phone: string;
  courts: string[];
  start: string;
  end: string;
  total: string;
  isPaid: boolean;
  paymentExempt?: boolean;
};

export function csvCell(value: string): string {
  const safe = /^[=+@\-\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function csvLocalDate(instant: Date, timezone: string): string {
  const { year, month, day } = localParts(instant, timezone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
function localTime(iso: string, timezone: string): string {
  const { hour, minute } = localParts(new Date(iso), timezone);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
export function buildReservationsCsv(rows: CsvRow[], timezone: string): string {
  const header =
    'Reference,Status,Source,Guest or player,Phone,Courts,Date,Start,End,Total,Paid';
  return (
    [
      header,
      ...rows.map((row) =>
        [
          row.reference,
          row.status,
          row.source,
          row.name,
          row.phone,
          row.courts.join('; '),
          csvLocalDate(new Date(row.start), timezone),
          localTime(row.start, timezone),
          localTime(row.end, timezone),
          row.total,
          row.paymentExempt ? 'No charge' : row.isPaid ? 'Yes' : 'No',
        ]
          // Only a phone consisting of + and 6–15 digits bypasses the guard.
          .map((value, index) =>
            index === 4 && /^\+\d{6,15}$/.test(value) ? value : csvCell(value),
          )
          .join(','),
      ),
    ].join('\r\n') + '\r\n'
  );
}
