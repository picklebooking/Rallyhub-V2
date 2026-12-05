import type { ActivityLogEntry } from '@workspace/shared';
import { buildActivityLogCsv } from './activity-log-csv';

function entry(over: Partial<ActivityLogEntry> = {}): ActivityLogEntry {
  return {
    id: 'id',
    seq: '1',
    tenantId: 't',
    venueId: 'v',
    actorId: 'u',
    actorName: 'Ana',
    actorRole: 'STAFF',
    actorEmail: null,
    action: 'PAYMENT_CONFIRMED',
    actionLabel: 'Payment confirmed',
    category: 'PAYMENTS',
    entityType: 'Reservation',
    entityId: 'r',
    entityLabel: 'RH-1',
    summary: 'Confirmed payment',
    before: { status: 'PAYMENT_SUBMITTED' },
    after: { status: 'CONFIRMED' },
    metadata: { venueName: 'Downtown', venueTimezone: 'Asia/Manila' },
    createdAt: '2026-01-01T00:30:00.000Z',
    ...over,
  };
}

describe('buildActivityLogCsv', () => {
  it('writes the header and one row with venue-local time', () => {
    const [header, row] = buildActivityLogCsv([entry()]).split('\r\n');
    expect(header).toBe(
      'Time,Actor,Role,Action,Subject,Venue,Summary,Before,After',
    );
    expect(row.startsWith('2026-01-01 08:30,Ana,STAFF,')).toBe(true);
    expect(row).toContain('Downtown');
    expect(row).toContain('RH-1');
  });

  it('falls back to UTC with a Z suffix when there is no venue timezone', () => {
    const csv = buildActivityLogCsv([entry({ metadata: null })]);
    expect(csv).toContain('2026-01-01 00:30Z');
  });

  it('falls back to UTC when the stored timezone is invalid', () => {
    const csv = buildActivityLogCsv([
      entry({ metadata: { venueName: 'X', venueTimezone: 'Not/AZone' } }),
    ]);
    expect(csv).toContain('2026-01-01 00:30Z');
  });

  it('neutralises formula injection in actor, summary and label', () => {
    const csv = buildActivityLogCsv([
      entry({ actorName: '=cmd|x', summary: '+1+1', entityLabel: '@SUM(A1)' }),
    ]);
    expect(csv).toContain("'=cmd|x");
    expect(csv).toContain("'+1+1");
    expect(csv).toContain("'@SUM(A1)");
  });

  it('quotes JSON diffs that contain commas and quotes', () => {
    const csv = buildActivityLogCsv([entry({ after: { a: 1, b: 'x' } })]);
    expect(csv).toContain('"{""a"":1,""b"":""x""}"');
  });

  it('writes only a header for no rows', () => {
    expect(buildActivityLogCsv([])).toBe(
      'Time,Actor,Role,Action,Subject,Venue,Summary,Before,After\r\n',
    );
  });
});
