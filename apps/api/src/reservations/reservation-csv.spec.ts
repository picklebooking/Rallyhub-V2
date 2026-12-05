import { csvCell, buildReservationsCsv, type CsvRow } from './reservation-csv';

const row: CsvRow = {
  reference: 'REF',
  status: 'CONFIRMED',
  source: 'MANUAL',
  name: 'Guest',
  phone: '123',
  courts: ['A', 'B'],
  start: '2030-01-01T02:00:00Z',
  end: '2030-01-01T03:00:00Z',
  total: '800.00',
  isPaid: false,
};
describe('Reservation CSV', () => {
  it('quotes commas, quotes, and newlines with RFC 4180 escaping', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('a"b')).toBe('"a""b"');
    expect(csvCell('a\nb')).toBe('"a\nb"');
  });
  it.each(['=', '+', '-', '@', '\t', '\r'])(
    'neutralises formula starter %j',
    (prefix) => {
      expect(csvCell(prefix + 'SUM(1)')).toContain("'" + prefix);
      const csv = buildReservationsCsv(
        [{ ...row, name: prefix + 'name', courts: [prefix + 'court'] }],
        'Asia/Manila',
      );
      expect(csv).toContain("'" + prefix + 'name');
      expect(csv).toContain("'" + prefix + 'court');
    },
  );
  it('writes one row per reservation, joins courts, and uses venue-local times', () => {
    const csv = buildReservationsCsv([row], 'Asia/Manila');
    expect(csv).toBe(
      'Reference,Status,Source,Guest or player,Phone,Courts,Date,Start,End,Total,Paid\r\nREF,CONFIRMED,MANUAL,Guest,123,A; B,2030-01-01,10:00,11:00,800.00,No\r\n',
    );
  });
  it('preserves quoted multiline fields', () => {
    expect(
      buildReservationsCsv(
        [{ ...row, name: 'Guest,"quoted"\nsecond line' }],
        'Asia/Manila',
      ),
    ).toContain('"Guest,""quoted""\nsecond line"');
  });
});
