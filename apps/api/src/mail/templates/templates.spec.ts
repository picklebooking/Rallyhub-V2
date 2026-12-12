import {
  paymentSubmittedVenueEmail,
  reservationConfirmedEmail,
  reservationReceivedEmail,
  reservationRejectedEmail,
  verificationEmail,
  resetPasswordEmail,
} from './index';
import type { ReservationEmailContext } from './types';

const context: ReservationEmailContext = {
  playerName: 'Mika Player',
  venue: {
    name: 'The Baseline Club',
    email: 'bookings@example.test',
    phone: '+63 900 000 0000',
  },
  reference: 'RH-ABC123',
  items: [
    {
      court: 'Court 1',
      start: new Date('2026-11-29T22:00:00.000Z'),
      end: new Date('2026-11-30T00:00:00.000Z'),
    },
  ],
  total: '1600.00',
  holdDeadline: new Date('2026-11-30T22:00:00.000Z'),
  reason: null,
  timezone: 'Asia/Manila',
};

describe('transactional email templates', () => {
  it('includes reservation details and venue-local times in every booking email', () => {
    const messages = [
      reservationReceivedEmail(context),
      paymentSubmittedVenueEmail(context),
      reservationConfirmedEmail(context),
      reservationRejectedEmail(context),
    ];
    for (const message of messages) {
      expect(message.subject).toContain(context.reference);
      expect(message.html).toContain(context.venue.name);
      expect(message.text).toContain(context.venue.name);
      expect(message.html).toContain(context.reference);
      expect(message.text).toContain(context.reference);
      expect(message.html).toContain('Nov 30, 2026');
      expect(message.text).toContain('Nov 30, 2026');
      expect(message.html).toContain('6:00 AM');
      expect(message.text).toContain('6:00 AM');
      expect(message.html).toContain(context.timezone);
      expect(message.text).toContain(context.timezone);
      expect(message.text.trim().length).toBeGreaterThan(0);
    }
  });

  it('escapes interpolated HTML in verification and reservation emails', () => {
    const unsafeContext: ReservationEmailContext = {
      ...context,
      playerName: '<script>alert("player")</script>',
      venue: {
        ...context.venue,
        name: '<img src=x onerror=alert(1)>',
      },
      items: [
        {
          ...context.items[0],
          court: '<script>court</script>',
        },
      ],
      reason: '<script>reason</script> & "quoted"',
    };
    const messages = [
      reservationReceivedEmail(unsafeContext),
      paymentSubmittedVenueEmail(unsafeContext),
      reservationConfirmedEmail(unsafeContext),
      reservationRejectedEmail(unsafeContext),
    ];
    for (const message of messages) {
      expect(message.html).not.toContain('<script>');
      expect(message.html).not.toContain('<img');
      expect(message.html).toContain('&lt;script&gt;');
    }
    expect(messages[3]?.html).toContain('&amp;');
    expect(messages[3]?.html).toContain('&quot;quoted&quot;');

    const verification = verificationEmail({
      name: '<script>player</script>',
      url: 'https://example.test/verify?token=a&next="/bookings"',
    });
    expect(verification.html).not.toContain('<script>');
    expect(verification.html).toContain('&lt;script&gt;');
    expect(verification.html).toContain('&amp;');
    expect(verification.text).toContain('https://example.test/verify');
  });

  it('allows rejection without a reason and includes one when provided', () => {
    const withoutReason = reservationRejectedEmail({
      ...context,
      reason: null,
    });
    const withReason = reservationRejectedEmail({
      ...context,
      reason: 'Court maintenance',
    });
    expect(withoutReason.html).not.toContain('Reason:');
    expect(withoutReason.text).not.toContain('Reason:');
    expect(withReason.html).toContain('Court maintenance');
    expect(withReason.text).toContain('Court maintenance');
  });

  it('creates a verification email with a text part and escaped link', () => {
    const message = verificationEmail({
      name: 'Mika Player',
      url: 'https://example.test/verify?token=abc&next=/bookings',
    });
    expect(message.subject).toBeTruthy();
    expect(message.html).toContain(
      'href="https://example.test/verify?token=abc&amp;next=/bookings"',
    );
    expect(message.text).toContain(
      'https://example.test/verify?token=abc&next=/bookings',
    );
  });
});

describe('reset password email', () => {
  it('states expiry and escapes the name and reset URL', () => {
    const message = resetPasswordEmail({
      name: '<script>Player</script>',
      url: 'https://example.test/reset?token=abc&next="home"',
    });
    expect(message.subject).toBe('Reset your RallyHub password');
    expect(message.html).not.toContain('<script>');
    expect(message.html).toContain('&lt;script&gt;');
    expect(message.html).toContain('token=abc&amp;next=&quot;home&quot;');
    expect(message.text).toContain('one hour');
  });
});
