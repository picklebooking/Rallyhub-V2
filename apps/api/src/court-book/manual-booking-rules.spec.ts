import {
  DEFAULT_VENUE_BOOKING_SETTINGS,
  evaluateBookingRules,
} from './booking-rules';

const now = new Date('2030-01-01T00:00:00Z');
const args = {
  start: new Date('2030-05-01T10:00:00+08:00'),
  durationHours: 1,
  now,
  timeZone: 'Asia/Manila',
  rules: DEFAULT_VENUE_BOOKING_SETTINGS,
};
describe('Manual lead-rule override', () => {
  it('skips horizon only when explicitly requested', () => {
    expect(evaluateBookingRules(args)).toBe('BEYOND_HORIZON');
    expect(
      evaluateBookingRules(args, { skipLeadRules: true, alignment: 'STAFF' }),
    ).toBeNull();
  });
  it.each([
    [{ start: new Date(+now - 1) }, 'START_IN_PAST'],
    [{ durationHours: 9 }, 'DURATION_OUT_OF_RANGE'],
    [{ start: new Date('2030-05-01T10:01:00+08:00') }, 'NOT_SLOT_ALIGNED'],
    [{ start: new Date('2030-05-01T02:00:00+08:00') }, 'OUTSIDE_OPENING_HOURS'],
  ] as const)('retains validation %j', (patch, code) => {
    expect(
      evaluateBookingRules(
        { ...args, ...patch },
        { skipLeadRules: true, alignment: 'STAFF' },
      ),
    ).toBe(code);
  });
});
