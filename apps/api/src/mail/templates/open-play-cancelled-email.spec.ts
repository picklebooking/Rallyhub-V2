import { openPlayCancelledEmail } from './open-play-cancelled-email';
import { formatVenueDateTime } from './layout';
it('formats cancellation time in the venue timezone and escapes venue names', () => {
  const startsAt = '2026-12-16T16:30:00Z';
  const email = openPlayCancelledEmail({
    venueName: '<Club>',
    courtName: 'Court 1',
    startsAt,
    timezone: 'Asia/Manila',
  });
  expect(email.text).toContain(formatVenueDateTime(startsAt, 'Asia/Manila'));
  expect(email.text).not.toContain(startsAt);
  expect(email.html).toContain('&lt;Club&gt;');
});
